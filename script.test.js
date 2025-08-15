const fs = require('fs');
const path = require('path');

// Mock Leaflet
const L = {
    map: jest.fn(() => ({
        setView: jest.fn(),
        fitBounds: jest.fn()
    })),
    tileLayer: jest.fn(() => ({
        addTo: jest.fn()
    })),
    polyline: jest.fn(() => ({
        addTo: jest.fn(),
        getBounds: jest.fn(() => ({
            isValid: jest.fn(() => true)
        }))
    })),
    featureGroup: jest.fn(() => ({
        addTo: jest.fn(),
        clearLayers: jest.fn()
    })),
    FeatureGroup: class {
        constructor() {
            this.addTo = jest.fn();
            this.clearLayers = jest.fn();
        }
    }
};
global.L = L;

// Load HTML and script
const html = fs.readFileSync(path.resolve(__dirname, './index.html'), 'utf8');
document.body.innerHTML = html;

// Mocking window.alert
global.alert = jest.fn();

require('./script.js');

describe('Google Timeline Visualizer', () => {
    let fileInput, startDateInput, endDateInput, filterButton;

    beforeEach(() => {
        // Reset the DOM and mocks before each test
        document.body.innerHTML = html;
        require('./script.js'); // Rerun the script to attach event listeners
        fileInput = document.getElementById('fileInput');
        startDateInput = document.getElementById('startDate');
        endDateInput = document.getElementById('endDate');
        filterButton = document.getElementById('filterButton');
        L.polyline().addTo.mockClear();
        global.alert.mockClear();
    });

    test('should plot locations when a valid JSON file is uploaded', () => {
        const locations = [
            { timestampMs: '1609459200000', latitudeE7: 34052230, longitudeE7: -118243680 }, // 2021-01-01
            { timestampMs: '1609545600000', latitudeE7: 36052230, longitudeE7: -120243680 }  // 2021-01-02
        ];
        const json = JSON.stringify({ locations });
        const file = new File([json], 'locations.json', { type: 'application/json' });

        // Simulate file upload
        const event = new Event('change');
        Object.defineProperty(event, 'target', {
            writable: false,
            value: { files: [file] }
        });
        fileInput.dispatchEvent(event);

        // Need to wait for FileReader to load
        return new Promise(resolve => {
            setTimeout(() => {
                expect(L.polyline().addTo).toHaveBeenCalledTimes(1);
                resolve();
            }, 100);
        });
    });

    test('should filter locations by date', async () => {
        const locations = [
            { timestampMs: '1609459200000', latitudeE7: 34052230, longitudeE7: -118243680 }, // 2021-01-01
            { timestampMs: '1609545600000', latitudeE7: 36052230, longitudeE7: -120243680 }, // 2021-01-02
            { timestampMs: '1609632000000', latitudeE7: 38052230, longitudeE7: -122243680 }  // 2021-01-03
        ];
        const json = JSON.stringify({ locations });
        const file = new File([json], 'locations.json', { type: 'application/json' });

        // Simulate file upload
        const changeEvent = new Event('change');
        Object.defineProperty(changeEvent, 'target', {
            writable: false,
            value: { files: [file] }
        });
        fileInput.dispatchEvent(changeEvent);

        // Wait for file to be processed
        await new Promise(resolve => setTimeout(resolve, 100));

        // Set date range and filter
        startDateInput.value = '2021-01-02';
        endDateInput.value = '2021-01-03';
        filterButton.click();

        // The polyline should be created with 2 points
        const polylineInstance = L.polyline.mock.results[L.polyline.mock.results.length - 1].value;
        const latLngs = L.polyline.mock.calls[L.polyline.mock.calls.length - 1][0];
        expect(latLngs.length).toBe(2);
        expect(latLngs[0]).toEqual([36.05223, -120.24368]);
        expect(latLngs[1]).toEqual([38.05223, -122.24368]);
    });

    test('should show an alert for invalid date range', () => {
        startDateInput.value = 'invalid-date';
        endDateInput.value = '2021-01-03';
        filterButton.click();
        expect(global.alert).toHaveBeenCalledWith('Please select valid start and end dates.');
    });

    test('should show an alert for invalid JSON file', () => {
        const invalidJson = '{"invalid": "data"}';
        const file = new File([invalidJson], 'locations.json', { type: 'application/json' });

        const event = new Event('change');
        Object.defineProperty(event, 'target', {
            writable: false,
            value: { files: [file] }
        });
        fileInput.dispatchEvent(event);

        return new Promise(resolve => {
            setTimeout(() => {
                expect(global.alert).toHaveBeenCalledWith('Invalid JSON file: "locations" array not found.');
                resolve();
            }, 100);
        });
    });
});
