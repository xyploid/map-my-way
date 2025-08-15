document.addEventListener('DOMContentLoaded', () => {
    const map = L.map('map').setView([20, 0], 2);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    const fileInput = document.getElementById('fileInput');
    const startDateInput = document.getElementById('startDate');
    const endDateInput = document.getElementById('endDate');
    const filterButton = document.getElementById('filterButton');

    let allLocations = [];
    let markersLayer = new L.FeatureGroup().addTo(map);

    fileInput.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (!file) {
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (data.locations) {
                    allLocations = data.locations;
                    plotLocations(allLocations);
                } else {
                    alert('Invalid JSON file: "locations" array not found.');
                }
            } catch (error) {
                alert('Error parsing JSON file.');
                console.error(error);
            }
        };
        reader.readAsText(file);
    });

    filterButton.addEventListener('click', () => {
        const startDate = new Date(startDateInput.value);
        const endDate = new Date(endDateInput.value);

        if (isNaN(startDate) || isNaN(endDate)) {
            alert('Please select valid start and end dates.');
            return;
        }

        const filteredLocations = allLocations.filter(location => {
            const locationDate = new Date(parseInt(location.timestampMs));
            return locationDate >= startDate && locationDate <= endDate;
        });

        plotLocations(filteredLocations);
    });

    function plotLocations(locations) {
        markersLayer.clearLayers();
        const latLngs = locations.map(location => {
            const lat = location.latitudeE7 / 1e7;
            const lng = location.longitudeE7 / 1e7;
            return [lat, lng];
        });

        if (latLngs.length > 0) {
            const polyline = L.polyline(latLngs, { color: 'blue' }).addTo(markersLayer);
            map.fitBounds(polyline.getBounds());
        }
    }
});
