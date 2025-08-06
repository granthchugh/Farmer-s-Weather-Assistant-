// --- DOM ELEMENTS ---
const locationInput = document.getElementById('locationInput');
const getReportBtn = document.getElementById('getReportBtn');
const loader = document.getElementById('loader');
const resultsDiv = document.getElementById('results');
const errorDiv = document.getElementById('error');

// --- EVENT LISTENER ---
getReportBtn.addEventListener('click', () => {
    const location = locationInput.value;
    if (location) {
        hideResults();
        loader.classList.remove('hidden');
        getCoordinates(location);
    }
});

// --- HELPER FUNCTIONS to hide/show elements ---
function hideResults() {
    resultsDiv.classList.add('hidden');
    errorDiv.classList.add('hidden');
    errorDiv.textContent = '';
}

function showError(message) {
    loader.classList.add('hidden');
    errorDiv.textContent = message;
    errorDiv.classList.remove('hidden');
}


// --- API FUNCTIONS ---

// Step 1: Get Latitude and Longitude for a given city name
function getCoordinates(location) {
    const geocodeUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${location}&count=1&language=en&format=json`;

    fetch(geocodeUrl)
        .then(response => response.json())
        .then(data => {
            if (data.results && data.results.length > 0) {
                const { latitude, longitude, name } = data.results[0];
                getWeatherData(latitude, longitude, name);
                displayNewsLinks(name); // Use the name from the API for accuracy
            } else {
                showError(`Could not find location: "${location}". Please be more specific.`);
            }
        })
        .catch(error => {
            console.error("Geocoding Error:", error);
            showError("Failed to connect to location service.");
        });
}

// Step 2: Use coordinates to get weather data from Open-Meteo
function getWeatherData(latitude, longitude, name) {
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;

    fetch(weatherUrl)
        .then(response => response.json())
        .then(data => {
            loader.classList.add('hidden');
            displayCurrentWeather(data.current_weather, name);
            displayForecast(data.daily);
            generateAIReport(data);
            resultsDiv.classList.remove('hidden');
        })
        .catch(error => {
            console.error("Weather Data Error:", error);
            showError("Failed to retrieve weather data.");
        });
}

// --- DISPLAY FUNCTIONS ---

function displayCurrentWeather(current, name) {
    const weatherInfo = `
        <strong>Location:</strong> ${name}<br>
        <strong>Temperature:</strong> ${current.temperature}°C<br>
        <strong>Wind Speed:</strong> ${current.windspeed} km/h<br>
        <strong>Condition:</strong> ${getWeatherDescription(current.weathercode)}
    `;
    document.getElementById('current-weather-info').innerHTML = weatherInfo;
}

function displayForecast(daily) {
    const forecastTableBody = document.querySelector("#forecast-table tbody");
    forecastTableBody.innerHTML = ""; // Clear old data

    daily.time.forEach((date, index) => {
        const row = `
            <tr>
                <td>${new Date(date).toLocaleDateString()}</td>
                <td>${daily.temperature_2m_max[index]}</td>
                <td>${daily.temperature_2m_min[index]}</td>
                <td>${daily.precipitation_sum[index]}</td>
                <td>${getWeatherDescription(daily.weathercode[index])}</td>
            </tr>
        `;
        forecastTableBody.innerHTML += row;
    });
}

// Generates the "AI" summary report based on the full dataset
function generateAIReport(data) {
    let report = "";
    const totalPrecipitation = data.daily.precipitation_sum.reduce((a, b) => a + b, 0);
    const avgTemp = (data.daily.temperature_2m_max.reduce((a, b) => a + b, 0) / data.daily.temperature_2m_max.length).toFixed(1);
    
    report += `<strong>Weekly Outlook:</strong> The average high temperature for the next week is expected to be around ${avgTemp}°C. `;

    if (totalPrecipitation > 20) {
        report += `Significant rainfall is expected, totaling over ${totalPrecipitation.toFixed(1)} mm. Ensure fields have proper drainage to avoid waterlogging. This is an excellent opportunity for planting moisture-loving crops. Keep an eye out for fungal diseases due to high humidity.`;
    } else if (totalPrecipitation > 5) {
        report += `Moderate rainfall of around ${totalPrecipitation.toFixed(1)} mm is forecasted. This should reduce the need for irrigation. Plan field activities around the drier days.`;
    } else {
        report += "The week looks mostly dry. Monitor soil moisture closely and prepare for irrigation, especially for young plants and vegetables. This is a good time for field work, harvesting, and pest control.";
    }

    report += `\n\n<strong>General Advice:</strong> Given the conditions, continue with routine crop monitoring. `;
    if(avgTemp > 28){
        report += `High temperatures may stress some crops, so check for signs of wilting in the afternoons.`;
    } else if (avgTemp < 12){
        report += `Cooler temperatures favor root vegetables and leafy greens. Protect sensitive plants if nighttime lows drop significantly.`;
    }

    document.getElementById('report-text').innerHTML = report;
}

function displayNewsLinks(location) {
    const linksContainer = document.getElementById('links-container');
    linksContainer.innerHTML = `
        <a href="https://www.google.com/search?q=weather+${location}" target="_blank">Google News</a>
        <a href="https://www.accuweather.com/en/search-locations?query=${location}" target="_blank">AccuWeather</a>
        <a href="https://weather.com/weather/today/l/${location}" target="_blank">The Weather Channel</a>
    `;
}

// --- WMO WEATHER CODE TRANSLATOR ---
function getWeatherDescription(code) {
    const codes = {
        0: 'Clear sky',
        1: 'Mainly clear',
        2: 'Partly cloudy',
        3: 'Overcast',
        45: 'Fog',
        48: 'Depositing rime fog',
        51: 'Light drizzle',
        53: 'Moderate drizzle',
        55: 'Dense drizzle',
        61: 'Slight rain',
        63: 'Moderate rain',
        65: 'Heavy rain',
        71: 'Slight snow fall',
        73: 'Moderate snow fall',
        75: 'Heavy snow fall',
        80: 'Slight rain showers',
        81: 'Moderate rain showers',
        82: 'Violent rain showers',
        95: 'Thunderstorm',
        96: 'Thunderstorm with slight hail',
        99: 'Thunderstorm with heavy hail',
    };
    return codes[code] || 'Unknown condition';
}