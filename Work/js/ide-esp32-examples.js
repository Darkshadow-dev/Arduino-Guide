/* ESP32 DevKit examples for the Arduino Guide editor. */
(function (root) {
  "use strict";

  const examples = {
    "esp32-blink": {
      notice: "Target: classic ESP32 DevKit. GPIO 2 is used for the LED; use a resistor with an external LED if your board has no built-in LED.",
      code: `// Classic ESP32 DevKit: LED on GPIO 2
const int ledPin = 2;

void setup() {
  pinMode(ledPin, OUTPUT);
}

void loop() {
  digitalWrite(ledPin, HIGH);
  delay(500);
  digitalWrite(ledPin, LOW);
  delay(500);
}`
    },

    "esp32-adc": {
      notice: "Connect a potentiometer between 3V3 and GND, with its wiper on GPIO 34. ESP32 GPIO is 3.3 V only.",
      code: `// Read a 0–3.3 V sensor or potentiometer on GPIO 34
const int sensorPin = 34;
const int ledPin = 2;

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
  pinMode(ledPin, OUTPUT);
}

void loop() {
  const int reading = analogRead(sensorPin);
  digitalWrite(ledPin, reading >= 2000 ? HIGH : LOW);
  Serial.print("GPIO 34 ADC (0–4095): ");
  Serial.println(reading);
  delay(200);
}`
    },

    "esp32-pwm": {
      notice: "Uses the Arduino-ESP32 3.x LEDC API. The GSE simulator does not emulate LEDC yet, so use Compile for this sketch.",
      code: `// Fade an LED on GPIO 18 with Arduino-ESP32 3.x LEDC
const int ledPin = 18;
const int pwmFrequency = 5000;
const int pwmResolution = 8;

void setup() {
  Serial.begin(115200);
  if (!ledcAttach(ledPin, pwmFrequency, pwmResolution)) {
    Serial.println("Could not attach the PWM channel.");
    while (true) delay(1000);
  }
}

void loop() {
  for (int duty = 0; duty <= 255; duty += 5) {
    ledcWrite(ledPin, duty);
    delay(20);
  }
  for (int duty = 255; duty >= 0; duty -= 5) {
    ledcWrite(ledPin, duty);
    delay(20);
  }
}`
    },

    "esp32-touch": {
      notice: "Target: classic ESP32 DevKit with capacitive touch support. GPIO 4 is the touch input. Touch and LED behavior are not modeled by GSE; use Compile for this sketch.",
      code: `// Touch GPIO 4 to switch the LED on GPIO 2
const int touchPin = 4;
const int ledPin = 2;
const int touchThreshold = 30;

void setup() {
  Serial.begin(115200);
  pinMode(ledPin, OUTPUT);
}

void loop() {
  const uint16_t touchValue = touchRead(touchPin);
  const bool touched = touchValue < touchThreshold;
  digitalWrite(ledPin, touched ? HIGH : LOW);
  Serial.print("Touch value: ");
  Serial.println(touchValue);
  delay(50);
}`
    },

    "esp32-oled": {
      notice: "Connect a 128×64 SSD1306 I²C OLED to 3V3, GND, GPIO 21 (SDA) and GPIO 22 (SCL). The cloud build includes Adafruit SSD1306 and GFX.",
      code: `#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// ESP32 DevKit I2C: SDA = GPIO 21, SCL = GPIO 22
Adafruit_SSD1306 display(128, 64, &Wire, -1);
const int ledPin = 2;
const int sensorPin = 34;

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
  pinMode(ledPin, OUTPUT);
  Wire.begin(21, 22);

  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("SSD1306 not found. Check power, SDA, SCL and address.");
    while (true) delay(1000);
  }

  display.setTextWrap(false);
}

void loop() {
  const int reading = analogRead(sensorPin);
  const bool bright = reading >= 2000;
  digitalWrite(ledPin, bright ? HIGH : LOW);

  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 0);
  display.println("ESP32 SENSOR");
  display.println();
  display.print("GPIO 34: ");
  display.println(reading);
  display.print("LED: ");
  display.println(bright ? "ON" : "OFF");
  display.display();

  Serial.print("GPIO 34 ADC: ");
  Serial.println(reading);
  delay(200);
}`
    },

    "esp32-dht-oled": {
      notice: "Requires a DHT22 on GPIO 4 and a 128×64 SSD1306 OLED on SDA 21/SCL 22. Power ESP32-side parts from 3V3. GSE does not emulate DHT sensors; use Compile for this sketch.",
      code: `#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <DHT.h>
#include <math.h>

const int dhtPin = 4;
DHT climate(dhtPin, DHT22);
Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
  climate.begin();

  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("SSD1306 not found. Check power, SDA, SCL and address.");
    while (true) delay(1000);
  }
}

void loop() {
  const float humidity = climate.readHumidity();
  const float temperature = climate.readTemperature();

  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 0);
  display.println("ESP32 CLIMATE");

  if (isnan(humidity) || isnan(temperature)) {
    display.println("DHT22 read failed");
    Serial.println("DHT22 read failed. Check GPIO 4 and sensor power.");
  } else {
    display.print("Temp: ");
    display.print(temperature, 1);
    display.println(" C");
    display.print("Humidity: ");
    display.print(humidity, 1);
    display.println(" %");
    Serial.print("Temperature C: ");
    Serial.print(temperature, 1);
    Serial.print(" | Humidity %: ");
    Serial.println(humidity, 1);
  }

  display.display();
  delay(2000);
}`
    },

    "esp32-wifi-scan": {
      notice: "Compile-only example. GSE cannot scan Wi-Fi. After uploading to a real ESP32, open Serial Monitor at 115200 baud.",
      code: `#include <WiFi.h>

void setup() {
  Serial.begin(115200);
  WiFi.mode(WIFI_STA);
  WiFi.disconnect();
  delay(100);
  Serial.println("ESP32 Wi-Fi scan ready.");
}

void loop() {
  Serial.println("Scanning...");
  const int networks = WiFi.scanNetworks();

  if (networks < 0) {
    Serial.println("Scan failed.");
  } else if (networks == 0) {
    Serial.println("No networks found.");
  } else {
    for (int i = 0; i < networks; i++) {
      Serial.print(i + 1);
      Serial.print(": ");
      Serial.print(WiFi.SSID(i));
      Serial.print(" (");
      Serial.print(WiFi.RSSI(i));
      Serial.println(" dBm)");
    }
  }

  WiFi.scanDelete();
  delay(5000);
}`
    }
  };

  root.IDEESPExamples = Object.freeze(examples);
})(window);

