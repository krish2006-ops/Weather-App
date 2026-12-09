
const weatherForm = document.getElementById("weatherForm");
const cityInput = document.getElementById("city");
const searchBtn = document.getElementById("searchBtn");
const locationBtn = document.getElementById("locationBtn");

const statusElement = document.getElementById("status");
const weatherContent = document.getElementById("weatherContent");

const weatherCodes = {
  0: ["Clear Sky", "☀️"],
  1: ["Mainly Clear", "🌤️"],
  2: ["Partly Cloudy", "⛅"],
  3: ["Overcast", "☁️"],
  45: ["Foggy", "🌫️"],
  48: ["Rime Fog", "🌫️"],
  51: ["Light Drizzle", "🌦️"],
  53: ["Drizzle", "🌦️"],
  55: ["Heavy Drizzle", "🌧️"],
  61: ["Light Rain", "🌦️"],
  63: ["Rain", "🌧️"],
  65: ["Heavy Rain", "🌧️"],
  71: ["Light Snow", "🌨️"],
  73: ["Snow", "❄️"],
  75: ["Heavy Snow", "❄️"],
  77: ["Snow Grains", "🌨️"],
  80: ["Rain Showers", "🌦️"],
  81: ["Heavy Showers", "🌧️"],
  82: ["Violent Showers", "⛈️"],
  85: ["Snow Showers", "🌨️"],
  86: ["Heavy Snow Showers", "❄️"],
  95: ["Thunderstorm", "⛈️"],
  96: ["Thunderstorm with Hail", "⛈️"],
  99: ["Heavy Thunderstorm", "⛈️"]
};

// Get weather description and icon
function getWeatherInfo(code) {
  return weatherCodes[code] || ["Unknown Weather", "🌡️"];
}

// Show status message
function showStatus(message, isError = false) {
  statusElement.textContent = message;
  statusElement.className = isError ? "status error" : "status";
}

// Load weather by city name
weatherForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const city = cityInput.value.trim();

  if (!city) {
    showStatus("Please enter a city name.", true);
    return;
  }

  await searchCity(city);
});

// Search city using geocoding API
async function searchCity(city) {
  setLoading(true);
  weatherContent.hidden = true;
  showStatus("Searching for city...");

  try {
    const url =
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Unable to search for this city.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
      throw new Error("City not found. Please check the spelling.");
    }

    const place = data.results[0];

    await getWeather(place.latitude, place.longitude, place.name, place.country);

  } catch (error) {
    showStatus(error.message, true);
  } finally {
    setLoading(false);
  }
}

// Fetch current weather and forecast
async function getWeather(latitude, longitude, city, country) {
  showStatus("Fetching weather information...");

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Unable to fetch weather data.");
    }

    const data = await response.json();

    displayWeather(data, city, country);

    showStatus("Weather information updated successfully.");

  } catch (error) {
    weatherContent.hidden = true;
    showStatus(error.message, true);
    throw error;
  }
}

// Display weather information
function displayWeather(data, city, country) {
  const current = data.current;
  const daily = data.daily;

  const weather = getWeatherInfo(current.weather_code);

  document.getElementById("cityName").textContent =
    country ? `${city}, ${country}` : city;

  document.getElementById("weatherDate").textContent =
    new Date(current.time).toLocaleString("en-IN", {
      dateStyle: "full",
      timeStyle: "short"
    });

  document.getElementById("temperature").textContent =
    `${Math.round(current.temperature_2m)}°C`;

  document.getElementById("description").textContent = weather[0];

  document.getElementById("weatherIcon").textContent = weather[1];

  document.getElementById("feelsLike").textContent =
    `Feels like ${Math.round(current.apparent_temperature)}°C`;

  document.getElementById("humidity").textContent =
    `${current.relative_humidity_2m}%`;

  document.getElementById("windSpeed").textContent =
    `${current.wind_speed_10m} km/h`;

  document.getElementById("feelsDetail").textContent =
    `${Math.round(current.apparent_temperature)}°C`;

  displayForecast(daily);

  weatherContent.hidden = false;
}

// Display five-day forecast
function displayForecast(daily) {
  const forecastGrid = document.getElementById("forecastGrid");

  forecastGrid.innerHTML = "";

  daily.time.forEach((date, index) => {
    const weather = getWeatherInfo(daily.weather_code[index]);

    const dayName = new Date(date + "T12:00:00")
      .toLocaleDateString("en-IN", {
        weekday: "short"
      });

    const card = document.createElement("div");
    card.className = "forecast-card";

    const day = document.createElement("p");
    day.textContent = dayName;

    const icon = document.createElement("span");
    icon.className = "forecast-icon";
    icon.textContent = weather[1];

    const condition = document.createElement("p");
    condition.textContent = weather[0];

    const maxTemp = document.createElement("h3");
    maxTemp.textContent =
      `${Math.round(daily.temperature_2m_max[index])}°`;

    const minTemp = document.createElement("p");
    minTemp.className = "min-temp";
    minTemp.textContent =
      `Min ${Math.round(daily.temperature_2m_min[index])}°`;

    card.append(day, icon, condition, maxTemp, minTemp);

    forecastGrid.appendChild(card);
  });
}

// Get current location
locationBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showStatus("Geolocation is not supported by your browser.", true);
    return;
  }

  setLoading(true);
  weatherContent.hidden = true;
  showStatus("Getting your current location...");

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        await getWeather(
          position.coords.latitude,
          position.coords.longitude,
          "Your Current Location",
          ""
        );
      } catch (error) {
        // Error is already displayed by getWeather().
      } finally {
        setLoading(false);
      }
    },
    (error) => {
      const messages = {
        1: "Location permission was denied. Please allow location access.",
        2: "Your location could not be determined.",
        3: "Location request timed out. Please try again."
      };

      showStatus(
        messages[error.code] || "Unable to access your location.",
        true
      );

      setLoading(false);
    },
    {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 300000
    }
  );
});

// Loading state
function setLoading(isLoading) {
  searchBtn.disabled = isLoading;
  locationBtn.disabled = isLoading;

  searchBtn.textContent = isLoading ? "Loading..." : "Search";
}
