const form = document.getElementById('searchForm');
const input = document.getElementById('cityInput');
const resultsEl = document.getElementById('results');

// Maps Open-Meteo's numeric weather codes to something human-readable
const WEATHER_CODES = {
  0: { label: 'Clear sky', icon: '☀️' },
  1: { label: 'Mostly clear', icon: '🌤️' },
  2: { label: 'Partly cloudy', icon: '⛅' },
  3: { label: 'Overcast', icon: '☁️' },
  45: { label: 'Fog', icon: '🌫️' },
  48: { label: 'Icy fog', icon: '🌫️' },
  51: { label: 'Light drizzle', icon: '🌦️' },
  53: { label: 'Drizzle', icon: '🌦️' },
  55: { label: 'Heavy drizzle', icon: '🌧️' },
  61: { label: 'Light rain', icon: '🌧️' },
  63: { label: 'Rain', icon: '🌧️' },
  65: { label: 'Heavy rain', icon: '🌧️' },
  71: { label: 'Light snow', icon: '🌨️' },
  73: { label: 'Snow', icon: '❄️' },
  75: { label: 'Heavy snow', icon: '❄️' },
  80: { label: 'Rain showers', icon: '🌦️' },
  81: { label: 'Showers', icon: '🌧️' },
  82: { label: 'Violent showers', icon: '⛈️' },
  95: { label: 'Thunderstorm', icon: '⛈️' },
};

function getWeatherInfo(code) {
  return WEATHER_CODES[code] || { label: 'Unknown', icon: '❔' };
}

form.addEventListener('submit', function (event) {
  event.preventDefault();

  const city = input.value.trim();
  if (!city) return;

  getCoordinates(city);
});

async function getCoordinates(city) {
  resultsEl.innerHTML = `<p>Searching for ${city}...</p>`;

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
    const response = await fetch(url);
    const data = await response.json();

    if (!data.results || data.results.length === 0) {
      resultsEl.innerHTML = `<p>Couldn't find "${city}". Try a different spelling.</p>`;
      return;
    }

    const place = data.results[0];
    getWeather(place);
  } catch (error) {
    console.error(error);
    resultsEl.innerHTML = `<p>Something went wrong. Please try again.</p>`;
  }
}

async function getWeather(place) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;

    const response = await fetch(url);
    const data = await response.json();

    renderWeather(place, data);
  } catch (error) {
    console.error(error);
    resultsEl.innerHTML = `<p>Couldn't load the weather. Please try again.</p>`;
  }
}

function renderWeather(place, data) {
  const current = data.current;
  const info = getWeatherInfo(current.weather_code);

  const locationName = [place.name, place.admin1, place.country]
    .filter(Boolean)
    .join(', ');

  // Build the 5-day forecast cards
  let forecastHtml = '';
  for (let i = 0; i < 5; i++) {
    const dayInfo = getWeatherInfo(data.daily.weather_code[i]);
    const date = new Date(data.daily.time[i]);
    const dayName = i === 0
      ? 'Today'
      : date.toLocaleDateString(undefined, { weekday: 'short' });

    forecastHtml += `
      <div class="day-card">
        <p>${dayName}</p>
        <p>${dayInfo.icon}</p>
        <p>${Math.round(data.daily.temperature_2m_max[i])}° / ${Math.round(data.daily.temperature_2m_min[i])}°</p>
      </div>
    `;
  }

  resultsEl.innerHTML = `
    <div class="current-weather">
      <h2>${locationName}</h2>
      <p class="temp">${Math.round(current.temperature_2m)}°C</p>
      <p>${info.icon} ${info.label}</p>
      <p>Feels like ${Math.round(current.apparent_temperature)}°C</p>
      <p>Humidity: ${current.relative_humidity_2m}% &nbsp;|&nbsp; Wind: ${Math.round(current.wind_speed_10m)} km/h</p>
    </div>
    <div class="forecast">
      ${forecastHtml}
    </div>
  `;
}