/* FILE MAP: examples data catalog consumed by Examples.html. Exported data: examples; the HTML page owns rendering and interaction functions. */
const examples = {
//Basic
blink:{
title:"Blink LED",
text:"Blink the built-in LED every second.",
filename:"blink",
code:`
void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {

  digitalWrite(LED_BUILTIN, HIGH);
  delay(1000);

  digitalWrite(LED_BUILTIN, LOW);
  delay(1000);

}`
},

button:{
title:"Button Input",
text:"Read a button using a digital pin.",
filename:"button",
code:`
void setup() {
  pinMode(2, INPUT_PULLUP);
}

void loop() {

  int value = digitalRead(2);

}`
},

"button-led":{
title:"Button + LED",
text:"Turn an LED on when a button is pressed.",
filename:"button-led",
code:`
void setup() {
  pinMode(13, OUTPUT);
}

void loop() {

  digitalWrite(13, HIGH);

}`
},
pwm:{
title:"PWM LED",
text:"Control LED brightness using PWM.",
filename:"pwm",
code:`
void setup(){
  pinMode(9, OUTPUT);
}

void loop(){

  analogWrite(9, 128);

}`
},
//Intermidiet
"multi-led":{
title:"Multiple LEDs",
text:"Control three LEDs independently and cycle through them.",
filename:"multi-led",
code:`
void setup(){

  pinMode(13, OUTPUT);
  pinMode(12, OUTPUT);
  pinMode(11, OUTPUT);

}

void loop(){

  digitalWrite(13, HIGH);
  digitalWrite(12, LOW);
  digitalWrite(11, LOW);

  delay(500);

  digitalWrite(13, LOW);
  digitalWrite(12, HIGH);
  digitalWrite(11, LOW);

  delay(500);

  digitalWrite(13, LOW);
  digitalWrite(12, LOW);
  digitalWrite(11, HIGH);

  delay(500);

}`
},

buzzer:{
title:"Buzzer",
text:"Play sound using a buzzer.",
filename:"buzzer",
code:`
void setup(){
  pinMode(6, OUTPUT);
}

void loop(){

  tone(6, 1000);
  delay(500);

  noTone(6);
  delay(500);

}`
},

analog:{
title:"Analog Sensor",
text:"Read analog voltage values.",
filename:"analog",
code:`
void setup(){
  Serial.begin(9600);
}

void loop(){

  int value = analogRead(A0);

  Serial.println(value);

  delay(200);

}`
},

joystick:{
title:"Joystick",
text:"Read joystick X/Y and button.",
filename:"joystick",
code:`
void setup(){
  pinMode(2, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop(){

  int x = analogRead(A0);
  int y = analogRead(A1);
  int button = digitalRead(2);

  Serial.print("X:");
  Serial.print(x);

  Serial.print(" Y:");
  Serial.print(y);

  Serial.print(" Button:");
  Serial.println(button);

  delay(200);

}`
},

oled:{
title:"OLED Display",
text:"Display text on a 128x64 I2C SSD1306 OLED.",
filename:"oled",
code:`
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64

Adafruit_SSD1306 display(
  SCREEN_WIDTH,
  SCREEN_HEIGHT,
  &Wire,
  -1
);

void setup(){

  if(!display.begin(
    SSD1306_SWITCHCAPVCC,
    0x3C
  )){
    while(true){
    }
  }

  display.clearDisplay();

  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);

  display.setCursor(0, 0);
  display.println("Arduino OLED");

  display.setCursor(0, 16);
  display.println("Hello World!");

  display.display();

}

void loop(){

}`
},
//Advanced
serial:{
title:"Serial Monitor",
text:"Send data to the PC.",
filename:"serial",
code:`
void setup(){
  Serial.begin(9600);
}

void loop(){

  Serial.println("Hello");

  delay(1000);

}`
},

timer:{
title:"Timer (millis)",
text:"Run code without delay blocking.",
filename:"timer",
code:`
unsigned long t = 0;

void setup(){
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop(){

  if(millis() - t > 1000){

    t = millis();

    digitalWrite(LED_BUILTIN, !digitalRead(LED_BUILTIN));

  }

}`
},

interrupts:{
title:"Interrupts",
text:"Use external interrupts.",
filename:"interrupts",
code:`
volatile bool triggered = false;

void blink(){

  triggered = true;

}

void setup(){

  pinMode(2, INPUT_PULLUP);

  pinMode(LED_BUILTIN, OUTPUT);

  attachInterrupt(digitalPinToInterrupt(2), blink, FALLING);

}

void loop(){

  if(triggered){

    triggered = false;

    digitalWrite(LED_BUILTIN, !digitalRead(LED_BUILTIN));

  }

}`
},

eeprom:{
title:"EEPROM Save",
text:"Store values permanently.",
filename:"eeprom",
code:`
#include <EEPROM.h>

int address = 0;

void setup(){

  Serial.begin(9600);

  EEPROM.write(address, 123);

  int value = EEPROM.read(address);

  Serial.println(value);

}

void loop(){

}`
},

"pwm-control":{
title:"PWM Control",
text:"Control brightness with PWM.",
filename:"pwm-control",
code:`
int led = 9;

void setup(){

  pinMode(led, OUTPUT);

}

void loop(){

  for(int i=0;i<255;i++){

    analogWrite(led, i);

    delay(5);

  }

  for(int i=255;i>0;i--){

    analogWrite(led, i);

    delay(5);

  }

}`
},
//Expert

"rtc-clock":{
title:"Digital Clock with RTC",
text:"Display accurate time and date using a DS3231 module.",
filename:"rtc-clock",
code:`
#include <Wire.h>
#include <RTClib.h>

RTC_DS3231 rtc;

void setup(){
  Serial.begin(9600);
  rtc.begin();
}

void loop(){
  DateTime now = rtc.now();

  Serial.print(now.hour());
  Serial.print(":");
  Serial.print(now.minute());
  Serial.print(":");
  Serial.println(now.second());

  delay(1000);
}`
},

"oled-menu":{
title:"OLED Display Menu",
text:"Create an interactive OLED menu using buttons.",
filename:"oled-menu",
code:`
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 display(128, 64, &Wire, -1);

int button = 2;
int menu = 0;

void setup(){
  pinMode(button, INPUT_PULLUP);
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
}

void loop(){
  if(digitalRead(button) == LOW){
    menu++;
    if(menu > 2) menu = 0;
    delay(250);
  }

  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 0);
  display.println("Arduino Menu");

  display.setCursor(0, 20);
  if(menu == 0) display.println("> Home");
  if(menu == 1) display.println("> Settings");
  if(menu == 2) display.println("> Information");

  display.display();
}`
},

"dc-motor-controller":{
title:"DC Motor Speed Controller",
text:"Control DC motor speed using PWM and an L298N driver.",
filename:"dc-motor-controller",
code:`
int enablePin = 9;
int in1 = 7;
int in2 = 8;

void setup(){
  pinMode(enablePin, OUTPUT);
  pinMode(in1, OUTPUT);
  pinMode(in2, OUTPUT);

  digitalWrite(in1, HIGH);
  digitalWrite(in2, LOW);
}

void loop(){
  for(int speed = 0; speed <= 255; speed++){
    analogWrite(enablePin, speed);
    delay(20);
  }

  for(int speed = 255; speed >= 0; speed--){
    analogWrite(enablePin, speed);
    delay(20);
  }
}`
},

"stepper-positioning":{
title:"Stepper Motor Positioning",
text:"Move a stepper motor between precise positions.",
filename:"stepper-positioning",
code:`
#include <Stepper.h>

const int steps = 2048;

Stepper motor(steps, 8, 10, 9, 11);

void setup(){
  motor.setSpeed(10);
}

void loop(){
  motor.step(steps);
  delay(500);

  motor.step(-steps);
  delay(500);
}`
},

"ultrasonic-radar":{
title:"Ultrasonic Radar",
text:"Scan surroundings using an ultrasonic sensor and servo motor.",
filename:"ultrasonic-radar",
code:`
#include <Servo.h>

Servo radar;

int trig = 7;
int echo = 6;

void setup(){
  Serial.begin(9600);

  pinMode(trig, OUTPUT);
  pinMode(echo, INPUT);

  radar.attach(9);
}

void loop(){
  for(int angle = 0; angle <= 180; angle += 5){
    radar.write(angle);
    delay(100);

    digitalWrite(trig, LOW);
    delayMicroseconds(2);
    digitalWrite(trig, HIGH);
    delayMicroseconds(10);
    digitalWrite(trig, LOW);

    long duration = pulseIn(echo, HIGH, 30000);
    int distance = duration * 0.034 / 2;

    Serial.print(angle);
    Serial.print(",");
    Serial.println(distance);
  }

  for(int angle = 180; angle >= 0; angle -= 5){
    radar.write(angle);
    delay(100);
  }
}`
},

"rfid-access":{
title:"RFID Access Control",
text:"Read RFID cards and identify authorized users.",
filename:"rfid-access",
code:`
#include <SPI.h>
#include <MFRC522.h>

#define SS_PIN 10
#define RST_PIN 9

MFRC522 rfid(SS_PIN, RST_PIN);

byte authorizedUID[] = {0xDE, 0xAD, 0xBE, 0xEF};

void setup(){
  Serial.begin(9600);
  SPI.begin();
  rfid.PCD_Init();
}

void loop(){
  if(!rfid.PICC_IsNewCardPresent()) return;
  if(!rfid.PICC_ReadCardSerial()) return;

  bool authorized = rfid.uid.size == 4;

  for(byte i = 0; i < 4 && authorized; i++){
    if(rfid.uid.uidByte[i] != authorizedUID[i]){
      authorized = false;
    }
  }

  if(authorized){
    Serial.println("Access Granted");
  }else{
    Serial.println("Access Denied");
  }

  rfid.PICC_HaltA();
}`
},

"sd-data-logger":{
title:"SD Card Data Logger",
text:"Record analog sensor readings onto an SD card.",
filename:"sd-data-logger",
code:`
#include <SPI.h>
#include <SD.h>

const int chipSelect = 10;

void setup(){
  Serial.begin(9600);

  if(!SD.begin(chipSelect)){
    Serial.println("SD Error");
    return;
  }

  File file = SD.open("data.txt", FILE_WRITE);

  if(file){
    file.println("Sensor Data");
    file.close();
  }
}

void loop(){
  int value = analogRead(A0);

  File file = SD.open("data.txt", FILE_WRITE);

  if(file){
    file.println(value);
    file.close();
  }

  Serial.println(value);
  delay(1000);
}`
},

"bluetooth-robot":{
title:"Bluetooth-Controlled Robot",
text:"Control two DC motors using Bluetooth serial commands.",
filename:"bluetooth-robot",
code:`
char command;

int left1 = 5;
int left2 = 6;
int right1 = 9;
int right2 = 10;

void setup(){
  Serial.begin(9600);

  pinMode(left1, OUTPUT);
  pinMode(left2, OUTPUT);
  pinMode(right1, OUTPUT);
  pinMode(right2, OUTPUT);
}

void stopMotors(){
  digitalWrite(left1, LOW);
  digitalWrite(left2, LOW);
  digitalWrite(right1, LOW);
  digitalWrite(right2, LOW);
}

void loop(){
  if(Serial.available()){
    command = Serial.read();
    stopMotors();

    if(command == 'F'){
      digitalWrite(left1, HIGH);
      digitalWrite(right1, HIGH);
    }

    if(command == 'B'){
      digitalWrite(left2, HIGH);
      digitalWrite(right2, HIGH);
    }

    if(command == 'L'){
      digitalWrite(left2, HIGH);
      digitalWrite(right1, HIGH);
    }

    if(command == 'R'){
      digitalWrite(left1, HIGH);
      digitalWrite(right2, HIGH);
    }
  }
}`
},
//Master
"pid-motor":{
title:"PID Motor Controller",
text:"Use proportional, integral and derivative control to regulate motor speed.",
filename:"pid-motor",
code:`
double kp = 2.0;
double ki = 0.5;
double kd = 0.1;

double target = 100;
double current = 0;
double integral = 0;
double previousError = 0;

unsigned long lastTime = 0;

void setup(){
  Serial.begin(9600);
}

void loop(){
  unsigned long now = millis();
  double dt = (now - lastTime) / 1000.0;

  if(dt <= 0) return;
  lastTime = now;

  double error = target - current;
  integral += error * dt;

  double derivative = (error - previousError) / dt;

  double output = kp * error + ki * integral + kd * derivative;

  previousError = error;

  Serial.println(output);

  delay(50);
}`
},

"robotic-arm":{
title:"Robotic Arm",
text:"Control multiple servo motors to coordinate robotic arm movement.",
filename:"robotic-arm",
code:`
#include <Servo.h>

Servo base;
Servo shoulder;
Servo elbow;
Servo gripper;

void setup(){
  base.attach(3);
  shoulder.attach(5);
  elbow.attach(6);
  gripper.attach(9);
}

void loop(){
  base.write(90);
  shoulder.write(90);
  elbow.write(90);
  gripper.write(30);
  delay(1000);

  base.write(45);
  shoulder.write(120);
  elbow.write(60);
  gripper.write(90);
  delay(1000);

  base.write(135);
  shoulder.write(60);
  elbow.write(120);
  gripper.write(30);
  delay(1000);
}`
},

"digital-scale":{
title:"Digital Weighing System",
text:"Measure weight using a load cell and HX711 amplifier.",
filename:"digital-scale",
code:`
#include "HX711.h"

HX711 scale;

const int dataPin = 3;
const int clockPin = 2;

void setup(){
  Serial.begin(9600);

  scale.begin(dataPin, clockPin);
  scale.set_scale(420.0);
  scale.tare();
}

void loop(){
  if(scale.is_ready()){
    float weight = scale.get_units(5);

    Serial.print("Weight: ");
    Serial.println(weight);
  }

  delay(500);
}`
},

"can-bus":{
title:"CAN Bus Communication",
text:"Exchange messages between controllers using an MCP2515 CAN module.",
filename:"can-bus",
code:`
#include <SPI.h>
#include <mcp_can.h>

MCP_CAN CAN0(10);

void setup(){
  Serial.begin(9600);

  CAN0.begin(MCP_ANY, CAN_500KBPS, MCP_8MHZ);
  CAN0.setMode(MCP_NORMAL);
}

void loop(){
  byte data[2] = {10, 20};

  CAN0.sendMsgBuf(0x100, 0, 2, data);

  delay(1000);

  if(CAN0.checkReceive() == CAN_MSGAVAIL){
    unsigned long id;
    byte len;
    byte buffer[8];

    CAN0.readMsgBuf(&id, &len, buffer);

    Serial.print("Message ID: ");
    Serial.println(id, HEX);
  }
}`
},

"autonomous-robot":{
title:"Autonomous Robot",
text:"Navigate around obstacles using ultrasonic distance measurements.",
filename:"autonomous-robot",
code:`
int trig = 7;
int echo = 8;

int leftMotor = 5;
int rightMotor = 6;

long getDistance(){
  digitalWrite(trig, LOW);
  delayMicroseconds(2);

  digitalWrite(trig, HIGH);
  delayMicroseconds(10);
  digitalWrite(trig, LOW);

  long duration = pulseIn(echo, HIGH, 30000);

  if(duration == 0) return 999;

  return duration * 0.034 / 2;
}

void setup(){
  pinMode(trig, OUTPUT);
  pinMode(echo, INPUT);

  pinMode(leftMotor, OUTPUT);
  pinMode(rightMotor, OUTPUT);
}

void loop(){
  long distance = getDistance();

  if(distance > 20){
    analogWrite(leftMotor, 180);
    analogWrite(rightMotor, 180);
  }else{
    analogWrite(leftMotor, 0);
    analogWrite(rightMotor, 0);
    delay(300);
  }
}`
},

"wireless-network":{
title:"Wireless Sensor Network",
text:"Send sensor measurements between ESP32 devices using ESP-NOW.",
filename:"wireless-network",
code:`
#include <WiFi.h>
#include <esp_now.h>

typedef struct {
  int temperature;
  int humidity;
} SensorData;

SensorData data;

void received(const uint8_t *mac, const uint8_t *incoming, int len){
  memcpy(&data, incoming, sizeof(data));

  Serial.print("Temperature: ");
  Serial.println(data.temperature);

  Serial.print("Humidity: ");
  Serial.println(data.humidity);
}

void setup(){
  Serial.begin(115200);

  WiFi.mode(WIFI_STA);

  if(esp_now_init() != ESP_OK){
    return;
  }

  esp_now_register_recv_cb(received);
}

void loop(){

}`
},

"smart-greenhouse":{
title:"Smart Greenhouse",
text:"Monitor temperature and humidity and automatically control watering.",
filename:"smart-greenhouse",
code:`
#include <DHT.h>

#define DHTPIN 2
#define DHTTYPE DHT11

DHT dht(DHTPIN, DHTTYPE);

int pump = 8;
int soil = A0;

void setup(){
  Serial.begin(9600);

  dht.begin();
  pinMode(pump, OUTPUT);
}

void loop(){
  float temperature = dht.readTemperature();
  float humidity = dht.readHumidity();

  int moisture = analogRead(soil);

  if(moisture > 600){
    digitalWrite(pump, HIGH);
  }else{
    digitalWrite(pump, LOW);
  }

  Serial.print("Temperature: ");
  Serial.println(temperature);

  Serial.print("Humidity: ");
  Serial.println(humidity);

  Serial.print("Soil: ");
  Serial.println(moisture);

  delay(2000);
}`
},

"control-panel":{
title:"Multi-Function Control Panel",
text:"Combine an OLED display, buttons, sensors and output control in one interface.",
filename:"control-panel",
code:`
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

Adafruit_SSD1306 display(128, 64, &Wire, -1);

int button = 2;
int led = 9;
int sensor = A0;

int mode = 0;

void setup(){
  pinMode(button, INPUT_PULLUP);
  pinMode(led, OUTPUT);

  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
}

void loop(){
  if(digitalRead(button) == LOW){
    mode = (mode + 1) % 3;
    delay(250);
  }

  int value = analogRead(sensor);

  digitalWrite(led, mode == 1 ? HIGH : LOW);

  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);

  display.setCursor(0, 0);
  display.println("Control Panel");

  display.setCursor(0, 20);
  display.print("Mode: ");
  display.println(mode);

  display.setCursor(0, 35);
  display.print("Sensor: ");
  display.println(value);

  display.display();

  delay(100);
}`
},













//Tests
"battery-monitor":{
title:"Battery Monitor",
text:"Read battery voltage.",
filename:"battery-monitor",
code:`
int pin = A0;

void setup(){

  Serial.begin(9600);

}

void loop(){

  int value = analogRead(pin);

  float voltage = value * (5.0 / 1023.0);

  Serial.println(voltage);

  delay(1000);

}`
},

"usb-monitor":{
title:"USB Voltage",
text:"Monitor USB voltage.",
filename:"usb-monitor",
code:`
int usbPin = A0;

void setup(){

  Serial.begin(9600);

}

void loop(){

  int raw = analogRead(usbPin);

  float voltage = raw * (5.0 / 1023.0);

  Serial.println(voltage);

  delay(500);

}`
},

"solar-monitor":{
title:"Solar Monitor",
text:"Monitor solar panel voltage.",
filename:"solar-monitor",
code:`
int solarPin = A0;

void setup(){

  Serial.begin(9600);

}

void loop(){

  int raw = analogRead(solarPin);

  float voltage = raw * (5.0 / 1023.0);

  Serial.print("Solar Voltage: ");

  Serial.println(voltage);

  delay(1000);

}`
},

"power-supply-test":{
title:"Power Supply Test",
text:"Check PSU voltage.",
filename:"power-supply-test",
code:`
int psuPin = A0;

void setup(){

  Serial.begin(9600);

}

void loop(){

  float voltage = analogRead(psuPin) * (5.0 / 1023.0);

  Serial.print("PSU: ");

  Serial.println(voltage);

  delay(1000);

}`
},

"low-voltage-alert":{
title:"Low Voltage Alert",
text:"Warn on low battery.",
filename:"low-voltage-alert",
code:`
int batteryPin = A0;

void setup(){

  Serial.begin(9600);

  pinMode(LED_BUILTIN, OUTPUT);

}

void loop(){

  float voltage = analogRead(batteryPin) * (5.0 / 1023.0);

  if(voltage < 3.0){

    digitalWrite(LED_BUILTIN, HIGH);

  }else{

    digitalWrite(LED_BUILTIN, LOW);

  }

  delay(500);

}`
},
//More Tests
"led-test":{
title:"LED Test",
text:"Basic LED blink test.",
filename:"led-test",
code:`
void setup(){

  pinMode(LED_BUILTIN, OUTPUT);

}

void loop(){

  digitalWrite(LED_BUILTIN, HIGH);

  delay(500);

  digitalWrite(LED_BUILTIN, LOW);

  delay(500);

}`
},

"speaker-test":{
title:"Speaker Test",
text:"Play test tones.",
filename:"speaker-test",
code:`
int speaker = 8;

void setup(){

}

void loop(){

  tone(speaker, 1000);

  delay(500);

  noTone(speaker);

  delay(500);

}`
},

"button-test":{
title:"Button Test",
text:"Test button input.",
filename:"button-test",
code:`
int button = 2;

void setup(){

  Serial.begin(9600);

  pinMode(button, INPUT_PULLUP);

}

void loop(){

  if(digitalRead(button) == LOW){

    Serial.println("Pressed");

  }

  delay(100);

}`
},

"relay-test":{
title:"Relay Test",
text:"Switch relay on/off.",
filename:"relay-test",
code:`
int relay = 7;

void setup(){

  pinMode(relay, OUTPUT);

}

void loop(){

  digitalWrite(relay, HIGH);

  delay(1000);

  digitalWrite(relay, LOW);

  delay(1000);

}`
},

"sensor-test":{
title:"Sensor Test",
text:"Basic analog sensor test.",
filename:"sensor-test",
code:`
int sensor = A0;

void setup(){

  Serial.begin(9600);

}

void loop(){

  int value = analogRead(sensor);

  Serial.println(value);

  delay(500);

}`
}

};




const newExamples = {
//Basic
blink:{
  title:"Blink LED — Explanation",
  text:"Explaining how blinking an LED works.",
  filename:"blink-explanation",
  code:`

void setup() { // Starts setup(). This function runs once when the Arduino starts or resets.

  pinMode(LED_BUILTIN, OUTPUT); // Sets the built-in LED pin as an OUTPUT so the Arduino can control it.
                                // On an Arduino Uno, LED_BUILTIN normally refers to digital pin 13.

} // Ends setup(). The Arduino now moves to loop().


void loop() { // Starts loop(). Everything inside this function repeats continuously while the Arduino is powered.

  digitalWrite(LED_BUILTIN, HIGH); // Sets the LED pin HIGH, which turns the built-in LED ON.

  delay(1000); // Pauses the program for 1000 milliseconds.
              // 1000 milliseconds = 1 second.
              // Increasing this number makes the LED stay ON longer.

  digitalWrite(LED_BUILTIN, LOW); // Sets the LED pin LOW, which turns the built-in LED OFF.

  delay(1000); // Waits another 1000 milliseconds = 1 second.
              // The LED remains OFF during this delay.

} // Ends loop().
  // The Arduino immediately starts loop() again.
  // Because loop() repeats forever, the LED continuously turns ON and OFF.
`
},

button:{
  title:"Button Input — Explanation",
  text:"Explaining how an Arduino reads a push button.",
  filename:"button-explanation",
  code:`

void setup() { // Starts setup(). It runs once when the Arduino starts.

  pinMode(2, INPUT_PULLUP); // Configures digital pin 2 as an input.
                           // INPUT_PULLUP also activates the Arduino's internal pull-up resistor.
                           // This means the pin normally reads HIGH.
                           // When a button connects pin 2 to GND, the pin reads LOW.

} // Ends setup().


void loop() { // Starts loop(). It repeats continuously.

  int value = digitalRead(2); // Reads the current state of digital pin 2.
                              // HIGH means the button is normally released.
                              // LOW means the button is connected to GND, normally meaning pressed.
                              // The result is stored inside the integer variable called value.

} // Ends loop().
  // The button is read again when loop() starts over.
`
},

"button-led":{
  title:"Button + LED — Explanation",
  text:"Explaining how a push button can control the flow of electricity to an LED.",
  filename:"button-led-explanation",
  code:`

void setup() { // Starts setup(). Runs once when the Arduino starts or resets.

  pinMode(13, OUTPUT); // Sets digital pin 13 as an OUTPUT.
                      // This allows the Arduino to send HIGH or LOW through pin 13.
                      // In this circuit, pin 13 supplies electricity to the button and LED.

} // Ends setup(). The Arduino now moves to loop().


void loop() { // Starts loop(). Everything inside repeats continuously.

  digitalWrite(13, HIGH); // Sets pin 13 HIGH.
                         // Electricity is now available at pin 13.
                         // The electricity travels through the resistor to the button.
                         // The button determines whether the circuit is open or closed.

} // Ends loop().
  // loop() starts again immediately.
  // Pin 13 remains HIGH, so electricity is continuously supplied to the circuit.
`
},
//Intermidiet
pwm:{
  title:"PWM LED — Explanation",
  text:"Explaining how PWM can control LED brightness.",
  filename:"pwm-explanation",
  code:`

void setup() { // Starts setup(). Runs once when the Arduino starts.

  pinMode(9, OUTPUT); // Sets digital pin 9 as an output.
                     // Pin 9 supports PWM on an Arduino Uno.
                     // PWM allows the Arduino to simulate different output levels.

} // Ends setup().


void loop() { // Starts the repeating loop.

  analogWrite(9, 128); // Sends a PWM value of 128 to pin 9.
                       // PWM values normally range from 0 to 255.
                       // 0 = completely OFF.
                       // 255 = completely ON.
                       // 128 is approximately half of the available PWM level.
                       // With an LED, this normally produces roughly half brightness.

} // Ends loop().
  // The same PWM value is continuously written to pin 9.
`
},

"multi-led":{
  title:"Multiple LEDs — Explanation",
  text:"Control three external LEDs independently using digital pins 11, 12 and 13.",
  filename:"multi-led-explanation",
  code:`
void setup(){ // Runs once when the Arduino starts.

  pinMode(13, OUTPUT); // Sets pin 13 as an output.
                       // Connect an LED and resistor to this pin.
                       // On an Arduino Uno, pin 13 also has the built-in LED.

  pinMode(12, OUTPUT); // Sets pin 12 as an output.
                       // This can control a second external LED.

  pinMode(11, OUTPUT); // Sets pin 11 as an output.
                       // This can control a third external LED.

} // setup() ends here.


void loop(){ // Runs repeatedly while the Arduino is powered.

  digitalWrite(13, HIGH); // Turns the LED connected to pin 13 ON.

  digitalWrite(12, LOW); // Turns the LED connected to pin 12 OFF.

  digitalWrite(11, LOW); // Turns the LED connected to pin 11 OFF.

  delay(500); // Waits half a second.


  digitalWrite(13, LOW); // Turns the LED on pin 13 OFF.

  digitalWrite(12, HIGH); // Turns the LED on pin 12 ON.

  digitalWrite(11, LOW); // Keeps the LED on pin 11 OFF.

  delay(500); // Waits half a second.


  digitalWrite(13, LOW); // Keeps the LED on pin 13 OFF.

  digitalWrite(12, LOW); // Turns the LED on pin 12 OFF.

  digitalWrite(11, HIGH); // Turns the LED on pin 11 ON.

  delay(500); // Waits half a second.

} // loop() starts again.
  // The three LEDs take turns turning ON.
`
},

buzzer:{
  title:"Buzzer — Explanation",
  text:"Explaining how Arduino can generate sound with a buzzer.",
  filename:"buzzer-explanation",
  code:`

void setup() { // Starts setup(). Runs once when the Arduino starts.

  pinMode(6, OUTPUT); // Sets digital pin 6 as an output.
                     // The buzzer is connected to this pin.

} // Ends setup().


void loop() { // Starts the repeating loop.

  tone(6, 1000); // Generates a tone on pin 6 at 1000 Hz.
                 // 1000 Hz means approximately 1000 cycles per second.
                 // This creates an audible tone on a suitable buzzer.

  delay(500); // Keeps the tone playing for 500 milliseconds = 0.5 seconds.

  noTone(6); // Stops the tone being generated on pin 6.

  delay(500); // Waits 500 milliseconds while the buzzer is silent.

} // Ends loop().
  // The tone starts again when loop() repeats.
`
},

analog:{
  title:"Analog Sensor — Explanation",
  text:"Read a sensor connected to A0 and display its analog value in the Serial Monitor.",
  filename:"analog-explanation",
  code:`

void setup() { // Runs once when the Arduino starts.

  Serial.begin(9600); // Starts communication with the computer.
                      // Open Serial Monitor and set it to 9600 baud.

}


void loop() { // Runs repeatedly while the Arduino is powered.

  int value = analogRead(A0); // Reads the voltage on analog pin A0.
                              // Arduino Uno returns a value from 0 to 1023.
                              // 0 = approximately 0V.
                              // 1023 = approximately 5V.

  Serial.print("Sensor: "); // Prints a label so the value is easier to understand.

  Serial.println(value); // Prints the sensor value and starts a new line.

  delay(200); // Waits 200 milliseconds before reading the sensor again.
              // This gives about 5 readings per second.

}
  // The loop repeats, continuously reading A0 and displaying the value.
  // Run Command is: arduino-cli monitor -p COM5 -c baudrate=4800
`
},

joystick:{
  title:"Joystick — Explanation",
  text:"Explaining how an Arduino reads joystick X, Y and button values.",
  filename:"joystick-explanation",
  code:`

void setup() { // Starts setup(). Runs once.

  pinMode(2, INPUT_PULLUP); // Sets pin 2 as the joystick button input.
                           // The internal pull-up keeps the input HIGH normally.
                           // Pressing the joystick button normally connects it to GND, producing LOW.

  Serial.begin(9600); // Starts serial communication at 9600 baud.
                      // Used to display joystick values on the PC.

} // Ends setup().


void loop() { // Starts the repeating loop.

  int x = analogRead(A0); // Reads the joystick's X-axis from analog pin A0.
                          // The value is normally between 0 and 1023.

  int y = analogRead(A1); // Reads the joystick's Y-axis from analog pin A1.
                          // The value is normally between 0 and 1023.

  int button = digitalRead(2); // Reads the joystick button on digital pin 2.
                               // HIGH normally means released.
                               // LOW normally means pressed.


  Serial.print("X:"); // Sends the text "X:" to the Serial Monitor.

  Serial.print(x); // Sends the current X-axis value.


  Serial.print(" Y:"); // Sends a space followed by "Y:".

  Serial.print(y); // Sends the current Y-axis value.


  Serial.print(" Button:"); // Sends the text "Button:".

  Serial.println(button); // Sends the button state and moves to the next line.


  delay(200); // Waits 200 milliseconds before reading everything again.

} // Ends loop().
`
},

oled:{
  title:"OLED Display — Explanation",
  text:"Display text on a 128×64 I2C SSD1306 OLED using the Adafruit libraries.",
  filename:"oled-explanation",
  code:`
#include <Wire.h> // Provides I2C communication for the OLED.

#include <Adafruit_GFX.h> // Provides graphics and text functions.

#include <Adafruit_SSD1306.h> // Provides support for the SSD1306 OLED controller.


#define SCREEN_WIDTH 128 // Defines the OLED width as 128 pixels.

#define SCREEN_HEIGHT 64 // Defines the OLED height as 64 pixels.


Adafruit_SSD1306 display(
  SCREEN_WIDTH,
  SCREEN_HEIGHT,
  &Wire,
  -1
); // Creates the OLED display object.
    // 128 = width.
    // 64 = height.
    // &Wire = use the Arduino I2C interface.
    // -1 = the OLED does not have a separate reset pin.


void setup(){ // Runs once when the Arduino starts.

  if(!display.begin(
    SSD1306_SWITCHCAPVCC,
    0x3C
  )){ // Starts the OLED at I2C address 0x3C.

    while(true){
      // Stops here if the OLED could not be initialized.
    }

  }


  display.clearDisplay(); // Clears the OLED drawing buffer.


  display.setTextSize(1); // Sets the text size.


  display.setTextColor(SSD1306_WHITE); // Makes the text white.


  display.setCursor(0, 0); // Places the text cursor at the top-left.


  display.println("Arduino OLED"); // Writes text into the display buffer.


  display.println(); // Adds an empty line.


  display.println("Hello!"); // Writes another line of text.


  display.display(); // Sends the buffer to the physical OLED.
                     // Without this command, the changes remain in memory.

}


void loop(){ // Runs repeatedly.

  // Nothing needs to happen here.
  // The OLED already contains the displayed text.

}`
},
//Advanced
serial:{
  title:"Serial Monitor — Explanation",
  text:"Explaining how Arduino sends text to a computer.",
  filename:"serial-explanation",
  code:`

void setup() { // Starts setup(). Runs once.

  Serial.begin(9600); // Starts serial communication at 9600 baud.
                      // This allows the Arduino to communicate with the PC.

} // Ends setup().


void loop() { // Starts the repeating loop.

  Serial.println("Hello"); // Sends the word "Hello" to the Serial Monitor.
                           // println() automatically adds a new line.

  delay(1000); // Waits 1000 milliseconds = 1 second.
              // This makes the Arduino send "Hello" once every second.

} // Ends loop().
  // The message is sent again when loop() repeats.
`
},

timer:{
  title:"Timer (millis) — Explanation",
  text:"Explaining how millis() can perform timing without delay().",
  filename:"timer-explanation",
  code:`

unsigned long t = 0; // Creates a variable named t for storing a time value.
                     // unsigned long is used because millis() returns an unsigned long.
                     // The variable starts at 0.


void setup() { // Starts setup(). Runs once.

  pinMode(LED_BUILTIN, OUTPUT); // Sets the built-in LED as an output.

} // Ends setup().


void loop() { // Starts the repeating loop.

  if(millis() - t > 1000){ // Gets the number of milliseconds since the Arduino started.
                           // It subtracts the previous stored time t.
                           // If more than 1000 milliseconds have passed, the code inside runs.
                           // Unlike delay(), millis() allows the loop to continue running while time passes.

    t = millis(); // Saves the current time.
                  // This becomes the starting point for the next 1-second interval.

    digitalWrite(
      LED_BUILTIN,
      !digitalRead(LED_BUILTIN)
    ); // Reads the current LED state and reverses it.
        // HIGH becomes LOW.
        // LOW becomes HIGH.
        // This makes the LED toggle every time the timer reaches the interval.

  } // Ends the if statement.

} // Ends loop().
  // loop() keeps running and repeatedly checks the elapsed time.
`
},

interrupts:{
  title:"Interrupts — Explanation",
  text:"Explaining how an external interrupt can react to a button immediately.",
  filename:"interrupts-explanation",
  code:`

volatile bool triggered = false; // Creates a Boolean variable.
                                 // false means the interrupt has not happened.
                                 // volatile tells the compiler that this value can change outside normal program flow.
                                 // This is important because an interrupt can change the variable.


void blink(){ // Defines a function that will be called by the interrupt.

  triggered = true; // Tells the main program that the interrupt occurred.

} // Ends the interrupt function.


void setup(){ // Starts setup(). Runs once.

  pinMode(2, INPUT_PULLUP); // Sets pin 2 as an input using the internal pull-up resistor.
                           // The pin normally reads HIGH.
                           // Connecting it to GND produces LOW.

  pinMode(LED_BUILTIN, OUTPUT); // Sets the built-in LED as an output.

  attachInterrupt(
    digitalPinToInterrupt(2),
    blink,
    FALLING
  ); // Connects the interrupt to pin 2.
      // digitalPinToInterrupt(2) converts pin 2 into the correct interrupt number.
      // blink is the function that runs when the interrupt happens.
      // FALLING means the interrupt triggers when the signal changes from HIGH to LOW.

} // Ends setup().


void loop(){ // Starts the normal program loop.

  if(triggered){ // Checks whether the interrupt changed triggered to true.

    triggered = false; // Clears the flag so the next interrupt can be detected.

    digitalWrite(
      LED_BUILTIN,
      !digitalRead(LED_BUILTIN)
    ); // Reads the current LED state and reverses it.
        // This makes the LED toggle whenever the interrupt occurs.

  } // Ends the if statement.

} // Ends loop().
`
},

eeprom:{
  title:"EEPROM Save — Explanation",
  text:"Explaining how Arduino can store data that survives a reset or power loss.",
  filename:"eeprom-explanation",
  code:`

#include <EEPROM.h> // Includes the EEPROM library.
                    // EEPROM provides non-volatile memory on boards that have it.


int address = 0; // Creates an integer containing the EEPROM memory address.
                // Address 0 means the first EEPROM location.


void setup(){ // Starts setup(). Runs once after startup or reset.

  Serial.begin(9600); // Starts serial communication so the stored value can be displayed.

  EEPROM.write(address, 123); // Writes the number 123 into EEPROM address 0.
                             // EEPROM keeps its stored value even after the Arduino loses power.

  int value = EEPROM.read(address); // Reads the value from EEPROM address 0.
                                    // The result is stored in the variable called value.

  Serial.println(value); // Prints the stored value to the Serial Monitor.

} // Ends setup().


void loop(){ // Starts loop().
             // Nothing needs to repeat in this example.

} // Ends loop().
`
},

"pwm-control":{
  title:"PWM Control — Explanation",
  text:"Explaining how a loop can smoothly increase and decrease LED brightness.",
  filename:"pwm-control-explanation",
  code:`

int led = 9; // Creates a variable containing the LED pin number.
             // Pin 9 supports PWM on an Arduino Uno.


void setup(){ // Starts setup().

  pinMode(led, OUTPUT); // Sets the LED pin as an output.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  for(int i=0;i<255;i++){ // Creates a for loop.
                          // i starts at 0.
                          // The loop continues while i is less than 255.
                          // i increases by 1 after every iteration.

    analogWrite(led, i); // Sends the current PWM value to the LED.
                         // As i increases, the LED becomes brighter.

    delay(5); // Waits 5 milliseconds between brightness changes.
              // This makes the brightness change gradually instead of instantly.

  } // Ends the first brightness loop.


  for(int i=255;i>0;i--){ // Starts a second loop.
                          // i starts at 255.
                          // The value decreases by 1 each time.
                          // This makes the LED become dimmer.

    analogWrite(led, i); // Applies the current PWM brightness.

    delay(5); // Waits 5 milliseconds before changing brightness again.

  } // Ends the second brightness loop.

} // Ends loop().
  // The brightness cycle starts again.
`
},
//Expert

"rtc-clock":{
  title:"Digital Clock with RTC — Explanation",
  text:"Learn how a DS3231 real-time clock keeps track of time and date.",
  filename:"rtc-clock-explanation",
  code:`

#include <Wire.h> // Includes the I2C communication library.
#include <RTClib.h> // Includes the library used to communicate with the RTC module.

RTC_DS3231 rtc; // Creates an RTC object for the DS3231 module.


void setup(){ // Starts setup().

  Serial.begin(9600); // Starts serial communication with the PC.

  if(!rtc.begin()){ // Checks whether the DS3231 module is connected.

    Serial.println("RTC not found"); // Prints an error if the module is missing.

    while(1); // Stops the program if the RTC cannot be found.

  } // Ends the RTC connection check.

  if(rtc.lostPower()){ // Checks whether the RTC lost its power.

    rtc.adjust(DateTime(F(__DATE__), F(__TIME__))); // Sets the clock to the date and time when this sketch was compiled.

  } // Ends the power check.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  DateTime now = rtc.now(); // Reads the current date and time from the RTC.

  Serial.print(now.hour()); // Prints the current hour.

  Serial.print(":"); // Prints a separator between hours and minutes.

  if(now.minute() < 10) Serial.print("0"); // Adds a zero before single-digit minutes.

  Serial.print(now.minute()); // Prints the current minute.

  Serial.print(":"); // Prints a separator between minutes and seconds.

  if(now.second() < 10) Serial.print("0"); // Adds a zero before single-digit seconds.

  Serial.println(now.second()); // Prints the seconds and moves to a new line.

  delay(1000); // Waits one second before reading the clock again.

} // Ends loop().
`
},

"oled-menu":{
  title:"OLED Display Menu — Explanation",
  text:"Create a simple interactive menu using an OLED display and a button.",
  filename:"oled-menu-explanation",
  code:`

#include <Wire.h> // Includes the I2C communication library.
#include <Adafruit_GFX.h> // Includes graphics and text drawing functions.
#include <Adafruit_SSD1306.h> // Includes the SSD1306 OLED display library.

Adafruit_SSD1306 display(128, 64, &Wire, -1); // Creates a 128x64 OLED display object using I2C.

int button = 2; // Stores the button pin number.
int menu = 0; // Stores the currently selected menu item.


void setup(){ // Starts setup().

  pinMode(button, INPUT_PULLUP); // Configures the button with the internal pull-up resistor.

  display.begin(SSD1306_SWITCHCAPVCC, 0x3C); // Starts the OLED display at I2C address 0x3C.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  if(digitalRead(button) == LOW){ // Checks whether the button is pressed.

    menu++; // Moves to the next menu item.

    if(menu > 2) menu = 0; // Returns to the first item after the last item.

    delay(250); // Adds a simple delay to reduce repeated button readings.

  } // Ends the button check.

  display.clearDisplay(); // Clears the previous display contents.

  display.setTextSize(1); // Sets the text size to normal.

  display.setTextColor(SSD1306_WHITE); // Sets the text color to white.

  display.setCursor(0, 0); // Moves the text cursor to the top-left corner.

  display.println("Arduino Menu"); // Prints the menu heading.

  display.setCursor(0, 20); // Moves the cursor down to the menu area.

  if(menu == 0) display.println("> Home"); // Displays Home when menu is 0.

  if(menu == 1) display.println("> Settings"); // Displays Settings when menu is 1.

  if(menu == 2) display.println("> Information"); // Displays Information when menu is 2.

  display.display(); // Sends the finished image to the physical OLED screen.

} // Ends loop().
`
},

"dc-motor-controller":{
  title:"DC Motor Speed Controller — Explanation",
  text:"Control a DC motor's speed using PWM and an L298N motor driver.",
  filename:"dc-motor-controller-explanation",
  code:`

int enablePin = 9; // Stores the PWM pin connected to the driver's enable input.
int in1 = 7; // Stores the first motor direction control pin.
int in2 = 8; // Stores the second motor direction control pin.


void setup(){ // Starts setup().

  pinMode(enablePin, OUTPUT); // Configures the motor speed pin as an output.

  pinMode(in1, OUTPUT); // Configures the first direction pin as an output.

  pinMode(in2, OUTPUT); // Configures the second direction pin as an output.

  digitalWrite(in1, HIGH); // Sets the first direction input HIGH.

  digitalWrite(in2, LOW); // Sets the second direction input LOW.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  for(int speed = 0; speed <= 255; speed++){ // Gradually increases PWM from 0 to 255.

    analogWrite(enablePin, speed); // Sends the current PWM value to the motor driver.

    delay(20); // Waits 20 milliseconds before increasing the speed again.

  } // Ends the acceleration loop.

  for(int speed = 255; speed >= 0; speed--){ // Gradually decreases PWM from 255 to 0.

    analogWrite(enablePin, speed); // Updates the motor speed.

    delay(20); // Waits 20 milliseconds before decreasing the speed again.

  } // Ends the deceleration loop.

} // Ends loop().
`
},

"stepper-positioning":{
  title:"Stepper Motor Positioning — Explanation",
  text:"Learn how a stepper motor moves through precise numbers of steps.",
  filename:"stepper-positioning-explanation",
  code:`

#include <Stepper.h> // Includes the library for controlling stepper motors.

const int steps = 2048; // Defines the approximate steps needed for one revolution of a typical geared 28BYJ-48 motor.

Stepper motor(steps, 8, 10, 9, 11); // Creates a motor object and assigns its four control pins.


void setup(){ // Starts setup().

  motor.setSpeed(10); // Sets the motor speed to 10 RPM.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  motor.step(steps); // Rotates the motor forward by one revolution.

  delay(500); // Waits half a second.

  motor.step(-steps); // Rotates the motor backward by one revolution.

  delay(500); // Waits half a second before repeating.

} // Ends loop().
`
},

"ultrasonic-radar":{
  title:"Ultrasonic Radar — Explanation",
  text:"Combine a servo motor and ultrasonic sensor to scan distances at different angles.",
  filename:"ultrasonic-radar-explanation",
  code:`

#include <Servo.h> // Includes the servo motor control library.

Servo radar; // Creates a servo object called radar.

int trig = 7; // Stores the ultrasonic sensor trigger pin.
int echo = 6; // Stores the ultrasonic sensor echo pin.


void setup(){ // Starts setup().

  Serial.begin(9600); // Starts serial communication with the PC.

  pinMode(trig, OUTPUT); // Configures the trigger pin as an output.

  pinMode(echo, INPUT); // Configures the echo pin as an input.

  radar.attach(9); // Connects the servo control signal to pin 9.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  for(int angle = 0; angle <= 180; angle += 5){ // Scans from 0 to 180 degrees in 5-degree increments.

    radar.write(angle); // Moves the servo to the current angle.

    delay(100); // Gives the servo time to reach its position.

    digitalWrite(trig, LOW); // Makes sure the trigger signal starts LOW.

    delayMicroseconds(2); // Waits two microseconds.

    digitalWrite(trig, HIGH); // Sends a HIGH trigger signal.

    delayMicroseconds(10); // Keeps the trigger signal HIGH for 10 microseconds.

    digitalWrite(trig, LOW); // Ends the trigger signal.

    long duration = pulseIn(echo, HIGH, 30000); // Measures how long the echo pin stays HIGH, with a 30 ms timeout.

    int distance = duration * 0.034 / 2; // Converts the sound travel time into an approximate distance in centimeters.

    Serial.print(angle); // Prints the current servo angle.

    Serial.print(","); // Separates the angle and distance with a comma.

    Serial.println(distance); // Prints the measured distance and starts a new line.

  } // Ends the forward scanning loop.

  for(int angle = 180; angle >= 0; angle -= 5){ // Moves the servo back toward zero degrees.

    radar.write(angle); // Sets the servo to the current return angle.

    delay(100); // Waits for the servo to move.

  } // Ends the return scanning loop.

} // Ends loop().
`
},

"rfid-access":{
  title:"RFID Access Control — Explanation",
  text:"Read RFID cards and compare their unique identifiers against an authorized card.",
  filename:"rfid-access-explanation",
  code:`

#include <SPI.h> // Includes the SPI communication library.
#include <MFRC522.h> // Includes the RFID reader library.

#define SS_PIN 10 // Defines the RFID reader's chip select pin.
#define RST_PIN 9 // Defines the RFID reader's reset pin.

MFRC522 rfid(SS_PIN, RST_PIN); // Creates an RFID reader object.

byte authorizedUID[] = {0xDE, 0xAD, 0xBE, 0xEF}; // Stores an example authorized card UID.


void setup(){ // Starts setup().

  Serial.begin(9600); // Starts communication with the PC.

  SPI.begin(); // Starts SPI communication.

  rfid.PCD_Init(); // Initializes the RFID reader.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  if(!rfid.PICC_IsNewCardPresent()) return; // Stops this loop iteration if no new card is detected.

  if(!rfid.PICC_ReadCardSerial()) return; // Stops if the card UID cannot be read.

  bool authorized = rfid.uid.size == 4; // Checks whether the card UID contains exactly four bytes.

  for(byte i = 0; i < 4 && authorized; i++){ // Checks each byte of the card UID.

    if(rfid.uid.uidByte[i] != authorizedUID[i]){ // Compares the current UID byte with the authorized UID.

      authorized = false; // Marks the card as unauthorized if a byte does not match.

    } // Ends the UID comparison.

  } // Ends the UID checking loop.

  if(authorized){ // Checks whether the card was authorized.

    Serial.println("Access Granted"); // Prints a successful access message.

  }else{ // Runs when the card is not authorized.

    Serial.println("Access Denied"); // Prints a denied access message.

  } // Ends the authorization check.

  rfid.PICC_HaltA(); // Stops communication with the current RFID card.

} // Ends loop().
`
},

"sd-data-logger":{
  title:"SD Card Data Logger — Explanation",
  text:"Read an analog sensor and save its measurements to a text file on an SD card.",
  filename:"sd-data-logger-explanation",
  code:`

#include <SPI.h> // Includes the SPI communication library.
#include <SD.h> // Includes functions for reading and writing SD cards.

const int chipSelect = 10; // Defines the SD card module's chip select pin.


void setup(){ // Starts setup().

  Serial.begin(9600); // Starts communication with the PC.

  if(!SD.begin(chipSelect)){ // Attempts to initialize the SD card.

    Serial.println("SD Error"); // Prints an error if the SD card cannot be initialized.

    while(1); // Stops the program if initialization fails.

  } // Ends the SD card initialization check.

  File file = SD.open("data.txt", FILE_WRITE); // Opens data.txt for writing or creates it if it does not exist.

  if(file){ // Checks whether the file opened successfully.

    file.println("Sensor Data"); // Writes a heading into the file.

    file.close(); // Saves changes and closes the file.

  } // Ends the file check.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  int value = analogRead(A0); // Reads the analog sensor connected to A0.

  File file = SD.open("data.txt", FILE_WRITE); // Opens the file for adding new data.

  if(file){ // Checks whether the file opened successfully.

    file.println(value); // Writes the current sensor reading to the file.

    file.close(); // Saves the data and closes the file.

  } // Ends the file check.

  Serial.println(value); // Prints the sensor reading to the Serial Monitor.

  delay(1000); // Waits one second before recording another measurement.

} // Ends loop().
`
},

"bluetooth-robot":{
  title:"Bluetooth-Controlled Robot — Explanation",
  text:"Control two DC motors wirelessly using Bluetooth serial commands.",
  filename:"bluetooth-robot-explanation",
  code:`

char command; // Stores the latest command received over Bluetooth.

int left1 = 5; // Stores the first left motor control pin.
int left2 = 6; // Stores the second left motor control pin.
int right1 = 9; // Stores the first right motor control pin.
int right2 = 10; // Stores the second right motor control pin.


void setup(){ // Starts setup().

  Serial.begin(9600); // Starts serial communication with the Bluetooth module.

  pinMode(left1, OUTPUT); // Configures the first left motor pin as an output.

  pinMode(left2, OUTPUT); // Configures the second left motor pin as an output.

  pinMode(right1, OUTPUT); // Configures the first right motor pin as an output.

  pinMode(right2, OUTPUT); // Configures the second right motor pin as an output.

} // Ends setup().


void stopMotors(){ // Creates a function that stops both motors.

  digitalWrite(left1, LOW); // Turns off the first left motor input.

  digitalWrite(left2, LOW); // Turns off the second left motor input.

  digitalWrite(right1, LOW); // Turns off the first right motor input.

  digitalWrite(right2, LOW); // Turns off the second right motor input.

} // Ends stopMotors().


void loop(){ // Starts the repeating loop.

  if(Serial.available()){ // Checks whether Bluetooth data has arrived.

    command = Serial.read(); // Reads one incoming character.

    stopMotors(); // Stops the motors before applying a new movement command.

    if(command == 'F'){ // Checks whether the command means forward.

      digitalWrite(left1, HIGH); // Activates the first left motor input.

      digitalWrite(right1, HIGH); // Activates the first right motor input.

    } // Ends the forward command.

    if(command == 'B'){ // Checks whether the command means backward.

      digitalWrite(left2, HIGH); // Activates the second left motor input.

      digitalWrite(right2, HIGH); // Activates the second right motor input.

    } // Ends the backward command.

    if(command == 'L'){ // Checks whether the command means turn left.

      digitalWrite(left2, HIGH); // Runs the left motor backward.

      digitalWrite(right1, HIGH); // Runs the right motor forward.

    } // Ends the left command.

    if(command == 'R'){ // Checks whether the command means turn right.

      digitalWrite(left1, HIGH); // Runs the left motor forward.

      digitalWrite(right2, HIGH); // Runs the right motor backward.

    } // Ends the right command.

  } // Ends the incoming command check.

} // Ends loop().
`
},

//Master

"pid-motor":{
  title:"PID Motor Controller — Explanation",
  text:"Understand proportional, integral and derivative control for regulating motor speed.",
  filename:"pid-motor-explanation",
  code:`

double kp = 2.0; // Stores the proportional gain.
double ki = 0.5; // Stores the integral gain.
double kd = 0.1; // Stores the derivative gain.

double target = 100; // Defines the desired motor speed.
double current = 0; // Stores the measured motor speed.
double integral = 0; // Stores the accumulated error.
double previousError = 0; // Stores the error from the previous calculation.

unsigned long lastTime = 0; // Stores the previous calculation time.


void setup(){ // Starts setup().

  Serial.begin(9600); // Starts serial communication with the PC.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  unsigned long now = millis(); // Reads the current time in milliseconds.

  double dt = (now - lastTime) / 1000.0; // Calculates the time passed in seconds.

  if(dt <= 0) return; // Prevents calculations when no time has passed.

  lastTime = now; // Updates the previous calculation time.

  double error = target - current; // Calculates the difference between desired and current speed.

  integral += error * dt; // Adds the current error over time to the integral value.

  double derivative = (error - previousError) / dt; // Calculates how quickly the error is changing.

  double output = kp * error + ki * integral + kd * derivative; // Combines all three PID calculations.

  previousError = error; // Saves the current error for the next calculation.

  Serial.println(output); // Prints the calculated PID output.

  delay(50); // Waits 50 milliseconds before the next calculation.

} // Ends loop().
`
},

"robotic-arm":{
  title:"Robotic Arm — Explanation",
  text:"Control four servo motors to create coordinated robotic arm movements.",
  filename:"robotic-arm-explanation",
  code:`

#include <Servo.h> // Includes the servo motor control library.

Servo base; // Creates a servo object for the base.
Servo shoulder; // Creates a servo object for the shoulder.
Servo elbow; // Creates a servo object for the elbow.
Servo gripper; // Creates a servo object for the gripper.


void setup(){ // Starts setup().

  base.attach(3); // Connects the base servo to pin 3.

  shoulder.attach(5); // Connects the shoulder servo to pin 5.

  elbow.attach(6); // Connects the elbow servo to pin 6.

  gripper.attach(9); // Connects the gripper servo to pin 9.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  base.write(90); // Moves the base servo to 90 degrees.

  shoulder.write(90); // Moves the shoulder servo to 90 degrees.

  elbow.write(90); // Moves the elbow servo to 90 degrees.

  gripper.write(30); // Moves the gripper servo to 30 degrees.

  delay(1000); // Waits one second.

  base.write(45); // Moves the base servo to 45 degrees.

  shoulder.write(120); // Moves the shoulder servo to 120 degrees.

  elbow.write(60); // Moves the elbow servo to 60 degrees.

  gripper.write(90); // Moves the gripper servo to 90 degrees.

  delay(1000); // Waits one second.

  base.write(135); // Moves the base servo to 135 degrees.

  shoulder.write(60); // Moves the shoulder servo to 60 degrees.

  elbow.write(120); // Moves the elbow servo to 120 degrees.

  gripper.write(30); // Moves the gripper servo to 30 degrees.

  delay(1000); // Waits one second before repeating.

} // Ends loop().
`
},

"digital-scale":{
  title:"Digital Weighing System — Explanation",
  text:"Measure weight using a load cell and an HX711 amplifier module.",
  filename:"digital-scale-explanation",
  code:`

#include "HX711.h" // Includes the library for communicating with the HX711 amplifier.

HX711 scale; // Creates a scale object.

const int dataPin = 3; // Stores the HX711 data pin.
const int clockPin = 2; // Stores the HX711 clock pin.


void setup(){ // Starts setup().

  Serial.begin(9600); // Starts communication with the PC.

  scale.begin(dataPin, clockPin); // Connects the HX711 object to its data and clock pins.

  scale.set_scale(420.0); // Sets an example calibration factor for the load cell.

  scale.tare(); // Resets the current reading to zero.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  if(scale.is_ready()){ // Checks whether the HX711 is ready to provide a measurement.

    float weight = scale.get_units(5); // Takes five readings and calculates an averaged weight value.

    Serial.print("Weight: "); // Prints the measurement label.

    Serial.println(weight); // Prints the calculated weight.

  } // Ends the measurement check.

  delay(500); // Waits half a second before checking again.

} // Ends loop().
`
},

"can-bus":{
  title:"CAN Bus Communication — Explanation",
  text:"Send and receive messages between controllers using an MCP2515 CAN module.",
  filename:"can-bus-explanation",
  code:`

#include <SPI.h> // Includes the SPI communication library.
#include <mcp_can.h> // Includes the MCP2515 CAN controller library.

MCP_CAN CAN0(10); // Creates a CAN controller object using chip select pin 10.


void setup(){ // Starts setup().

  Serial.begin(9600); // Starts communication with the PC.

  CAN0.begin(MCP_ANY, CAN_500KBPS, MCP_8MHZ); // Initializes CAN communication at 500 kbps using an 8 MHz oscillator.

  CAN0.setMode(MCP_NORMAL); // Sets the CAN controller to normal operating mode.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  byte data[2] = {10, 20}; // Creates an array containing two data bytes.

  CAN0.sendMsgBuf(0x100, 0, 2, data); // Sends two bytes using CAN message ID 0x100.

  delay(1000); // Waits one second between transmissions.

  if(CAN0.checkReceive() == CAN_MSGAVAIL){ // Checks whether a CAN message has arrived.

    unsigned long id; // Creates a variable for the received message ID.

    byte len; // Creates a variable for the received message length.

    byte buffer[8]; // Creates an array to store up to eight received data bytes.

    CAN0.readMsgBuf(&id, &len, buffer); // Reads the incoming message and stores its ID, length and data.

    Serial.print("Message ID: "); // Prints a label for the message ID.

    Serial.println(id, HEX); // Prints the message ID in hexadecimal format.

  } // Ends the received message check.

} // Ends loop().
`
},

"autonomous-robot":{
  title:"Autonomous Robot — Explanation",
  text:"Use an ultrasonic sensor to detect obstacles and control two motor outputs.",
  filename:"autonomous-robot-explanation",
  code:`

int trig = 7; // Stores the ultrasonic trigger pin.
int echo = 8; // Stores the ultrasonic echo pin.

int leftMotor = 5; // Stores the left motor driver's PWM pin.
int rightMotor = 6; // Stores the right motor driver's PWM pin.


long getDistance(){ // Creates a function that measures distance.

  digitalWrite(trig, LOW); // Ensures the trigger starts LOW.

  delayMicroseconds(2); // Waits two microseconds.

  digitalWrite(trig, HIGH); // Sends the ultrasonic trigger pulse.

  delayMicroseconds(10); // Keeps the trigger HIGH for ten microseconds.

  digitalWrite(trig, LOW); // Ends the trigger pulse.

  long duration = pulseIn(echo, HIGH, 30000); // Measures the returning echo with a 30 ms timeout.

  if(duration == 0) return 999; // Returns 999 if no echo was received.

  return duration * 0.034 / 2; // Converts the sound travel time into centimeters.

} // Ends getDistance().


void setup(){ // Starts setup().

  pinMode(trig, OUTPUT); // Configures the trigger pin as an output.

  pinMode(echo, INPUT); // Configures the echo pin as an input.

  pinMode(leftMotor, OUTPUT); // Configures the left motor driver input as an output.

  pinMode(rightMotor, OUTPUT); // Configures the right motor driver input as an output.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  long distance = getDistance(); // Reads the distance measured by the ultrasonic sensor.

  if(distance > 20){ // Checks whether the detected object is more than 20 cm away.

    analogWrite(leftMotor, 180); // Sets the left motor driver's PWM output to 180.

    analogWrite(rightMotor, 180); // Sets the right motor driver's PWM output to 180.

  }else{ // Runs when an obstacle is 20 cm away or closer.

    analogWrite(leftMotor, 0); // Stops the left motor output.

    analogWrite(rightMotor, 0); // Stops the right motor output.

    delay(300); // Waits 300 milliseconds.

  } // Ends the obstacle check.

} // Ends loop().
`
},

"wireless-network":{
  title:"Wireless Sensor Network — Explanation",
  text:"Exchange sensor data between ESP32 devices using ESP-NOW wireless communication.",
  filename:"wireless-network-explanation",
  code:`

#include <WiFi.h> // Includes ESP32 WiFi functionality.
#include <esp_now.h> // Includes ESP-NOW wireless communication functions.

typedef struct { // Defines a custom structure for sensor information.

  int temperature; // Stores the temperature measurement.

  int humidity; // Stores the humidity measurement.

} SensorData; // Names the structure SensorData.


SensorData data; // Creates a variable to hold received sensor information.


void received(const uint8_t *mac, const uint8_t *incoming, int len){ // Defines the function called when wireless data arrives.

  if(len != sizeof(data)) return; // Checks that the incoming message has the expected size.

  memcpy(&data, incoming, sizeof(data)); // Copies the received bytes into the sensor data structure.

  Serial.print("Temperature: "); // Prints the temperature label.

  Serial.println(data.temperature); // Prints the received temperature.

  Serial.print("Humidity: "); // Prints the humidity label.

  Serial.println(data.humidity); // Prints the received humidity.

} // Ends received().


void setup(){ // Starts setup().

  Serial.begin(115200); // Starts serial communication at 115200 baud.

  WiFi.mode(WIFI_STA); // Sets the ESP32 to station mode.

  if(esp_now_init() != ESP_OK){ // Attempts to initialize ESP-NOW.

    return; // Stops setup if initialization fails.

  } // Ends the initialization check.

  esp_now_register_recv_cb(received); // Registers the function that handles incoming messages.

} // Ends setup().


void loop(){ // Starts the repeating loop.

} // Ends loop().
`
},

"smart-greenhouse":{
  title:"Smart Greenhouse — Explanation",
  text:"Monitor environmental conditions and automatically control a watering pump.",
  filename:"smart-greenhouse-explanation",
  code:`

#include <DHT.h> // Includes the DHT sensor library.

#define DHTPIN 2 // Defines the digital pin connected to the DHT sensor.
#define DHTTYPE DHT11 // Defines the sensor model as DHT11.

DHT dht(DHTPIN, DHTTYPE); // Creates a DHT sensor object.

int pump = 8; // Stores the pump control pin.
int soil = A0; // Stores the analog soil moisture sensor pin.


void setup(){ // Starts setup().

  Serial.begin(9600); // Starts serial communication with the PC.

  dht.begin(); // Initializes the temperature and humidity sensor.

  pinMode(pump, OUTPUT); // Configures the pump control pin as an output.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  float temperature = dht.readTemperature(); // Reads the temperature in degrees Celsius.

  float humidity = dht.readHumidity(); // Reads the relative humidity percentage.

  int moisture = analogRead(soil); // Reads the analog soil moisture sensor value.

  if(moisture > 600){ // Checks whether the soil reading indicates dry soil.

    digitalWrite(pump, HIGH); // Activates the pump through its driver or relay.

  }else{ // Runs when the soil reading does not indicate dry soil.

    digitalWrite(pump, LOW); // Turns off the pump.

  } // Ends the soil moisture check.

  Serial.print("Temperature: "); // Prints the temperature label.

  Serial.println(temperature); // Prints the measured temperature.

  Serial.print("Humidity: "); // Prints the humidity label.

  Serial.println(humidity); // Prints the measured humidity.

  Serial.print("Soil: "); // Prints the soil moisture label.

  Serial.println(moisture); // Prints the analog soil moisture reading.

  delay(2000); // Waits two seconds before the next measurement.

} // Ends loop().
`
},

"control-panel":{
  title:"Multi-Function Control Panel — Explanation",
  text:"Combine an OLED display, button input, analog sensor and LED output into one control interface.",
  filename:"control-panel-explanation",
  code:`

#include <Wire.h> // Includes the I2C communication library.
#include <Adafruit_GFX.h> // Includes graphics and text drawing functions.
#include <Adafruit_SSD1306.h> // Includes the SSD1306 OLED display library.

Adafruit_SSD1306 display(128, 64, &Wire, -1); // Creates a 128x64 OLED display object.

int button = 2; // Stores the button input pin.
int led = 9; // Stores the LED output pin.
int sensor = A0; // Stores the analog sensor input pin.

int mode = 0; // Stores the currently selected operating mode.


void setup(){ // Starts setup().

  pinMode(button, INPUT_PULLUP); // Configures the button with an internal pull-up resistor.

  pinMode(led, OUTPUT); // Configures the LED pin as an output.

  display.begin(SSD1306_SWITCHCAPVCC, 0x3C); // Initializes the OLED display at address 0x3C.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  if(digitalRead(button) == LOW){ // Checks whether the button is pressed.

    mode = (mode + 1) % 3; // Moves to the next mode, returning to zero after mode two.

    delay(250); // Adds a simple delay to reduce repeated button readings.

  } // Ends the button check.

  int value = analogRead(sensor); // Reads the analog sensor value.

  digitalWrite(led, mode == 1 ? HIGH : LOW); // Turns the LED on only when mode one is selected.

  display.clearDisplay(); // Clears the previous display contents.

  display.setTextSize(1); // Sets the text size.

  display.setTextColor(SSD1306_WHITE); // Sets the text color to white.

  display.setCursor(0, 0); // Positions the cursor at the top-left corner.

  display.println("Control Panel"); // Prints the control panel heading.

  display.setCursor(0, 20); // Moves the cursor to the next display section.

  display.print("Mode: "); // Prints the mode label.

  display.println(mode); // Prints the current mode number.

  display.setCursor(0, 35); // Moves the cursor to the sensor information section.

  display.print("Sensor: "); // Prints the sensor label.

  display.println(value); // Prints the current sensor reading.

  display.display(); // Updates the physical OLED screen with the new information.

  delay(100); // Waits 100 milliseconds before refreshing the display again.

} // Ends loop().
`
},

//TEST
"battery-monitor":{
  title:"Battery Monitor — Explanation",
  text:"Explaining how an analog input can be converted into an estimated voltage.",
  filename:"battery-monitor-explanation",
  code:`

int pin = A0; // Stores analog pin A0 in a variable called pin.
              // The battery measurement is connected to this analog input.


void setup(){ // Starts setup().

  Serial.begin(9600); // Starts communication with the PC at 9600 baud.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  int value = analogRead(pin); // Reads the analog voltage on A0.
                               // On an Arduino Uno this normally returns 0 to 1023.

  float voltage =
    value * (5.0 / 1023.0); // Converts the ADC value into an estimated voltage.
                            // 1023 represents approximately 5V when using a 5V reference.
                            // This simple formula assumes the measured voltage is within the ADC range.
                            // A real battery may require a voltage divider before connecting it to A0.

  Serial.println(voltage); // Prints the calculated voltage to the Serial Monitor.

  delay(1000); // Waits one second before taking another measurement.

} // Ends loop().
`
},

"usb-monitor":{
  title:"USB Voltage — Explanation",
  text:"Explaining how an analog input can be used to monitor a voltage.",
  filename:"usb-monitor-explanation",
  code:`

int usbPin = A0; // Stores analog pin A0 in the variable usbPin.
                 // This is where the voltage measurement is expected.


void setup(){ // Starts setup().

  Serial.begin(9600); // Starts Serial communication at 9600 baud.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  int raw = analogRead(usbPin); // Reads the analog value from A0.
                                // The Arduino Uno ADC normally produces a value from 0 to 1023.

  float voltage =
    raw * (5.0 / 1023.0); // Converts the ADC reading into an estimated voltage.
                          // This assumes a 5V reference and that the measured voltage
                          // has been safely reduced to the ADC's allowed input range.

  Serial.println(voltage); // Prints the calculated voltage to the Serial Monitor.

  delay(500); // Waits 500 milliseconds before measuring again.

} // Ends loop().
`
},

"solar-monitor":{
  title:"Solar Monitor — Explanation",
  text:"Explaining how an analog input can monitor solar panel voltage.",
  filename:"solar-monitor-explanation",
  code:`

int solarPin = A0; // Stores analog pin A0 in the variable solarPin.
                   // The solar panel measurement is expected here.


void setup(){ // Starts setup().

  Serial.begin(9600); // Starts serial communication at 9600 baud.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  int raw = analogRead(solarPin); // Reads the voltage measurement from A0.
                                  // The Arduino converts the analog voltage into a number from 0 to 1023.

  float voltage =
    raw * (5.0 / 1023.0); // Converts the ADC reading into an estimated voltage.
                          // This assumes a 5V reference.
                          // A solar panel may produce more voltage than the Arduino input can safely accept,
                          // so a suitable voltage divider is normally required.

  Serial.print("Solar Voltage: "); // Prints a label before the voltage.

  Serial.println(voltage); // Prints the calculated voltage and moves to the next line.

  delay(1000); // Waits one second before taking another reading.

} // Ends loop().
`
},

"power-supply-test":{
  title:"Power Supply Test — Explanation",
  text:"Explaining how an analog input can be used to measure a power supply.",
  filename:"power-supply-test-explanation",
  code:`

int psuPin = A0; // Stores analog pin A0 as the measurement input.


void setup(){ // Starts setup().

  Serial.begin(9600); // Starts serial communication with the PC.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  float voltage =
    analogRead(psuPin) * (5.0 / 1023.0); // Reads the analog input and converts the ADC value to an estimated voltage.
                                         // This assumes a 5V analog reference.
                                         // A voltage divider is required if the power supply is higher
                                         // than the Arduino analog input can safely handle.

  Serial.print("PSU: "); // Prints the label "PSU:".

  Serial.println(voltage); // Prints the calculated voltage.

  delay(1000); // Waits one second before checking again.

} // Ends loop().
`
},

"low-voltage-alert":{
  title:"Low Voltage Alert — Explanation",
  text:"Explaining how an Arduino can detect a low voltage and turn on an LED.",
  filename:"low-voltage-alert-explanation",
  code:`

int batteryPin = A0; // Stores analog pin A0 as the battery measurement input.


void setup(){ // Starts setup().

  Serial.begin(9600); // Starts serial communication with the PC.

  pinMode(LED_BUILTIN, OUTPUT); // Sets the built-in LED as an output.
                               // The LED will be used as the warning indicator.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  float voltage =
    analogRead(batteryPin) * (5.0 / 1023.0); // Reads the battery measurement and converts it into voltage.
                                             // This assumes a 5V analog reference.
                                             // A voltage divider may be required for batteries above the ADC range.

  if(voltage < 3.0){ // Checks whether the calculated voltage is below 3.0V.

    digitalWrite(LED_BUILTIN, HIGH); // If the voltage is below 3.0V, turn the warning LED ON.

  }else{ // Runs when the voltage is 3.0V or higher.

    digitalWrite(LED_BUILTIN, LOW); // Turns the warning LED OFF.

  } // Ends the voltage check.

  delay(500); // Waits 500 milliseconds before checking the voltage again.

} // Ends loop().
`
},
// MORE TESTS
"led-test":{
  title:"LED Test — Explanation",
  text:"Explaining a simple LED test program.",
  filename:"led-test-explanation",
  code:`

void setup(){ // Starts setup(). Runs once.

  pinMode(LED_BUILTIN, OUTPUT); // Sets the built-in LED pin as an output.
                               // On an Arduino Uno this normally refers to pin 13.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  digitalWrite(LED_BUILTIN, HIGH); // Turns the built-in LED ON.

  delay(500); // Keeps the LED ON for 500 milliseconds = 0.5 seconds.

  digitalWrite(LED_BUILTIN, LOW); // Turns the built-in LED OFF.

  delay(500); // Keeps the LED OFF for 500 milliseconds = 0.5 seconds.

} // Ends loop().
  // The LED repeatedly flashes twice per second.
`
},

"speaker-test":{
  title:"Speaker Test — Explanation",
  text:"Explaining how Arduino can test a speaker or buzzer with a tone.",
  filename:"speaker-test-explanation",
  code:`

int speaker = 8; // Stores digital pin 8 as the speaker output pin.


void setup(){ // Starts setup().
              // Nothing needs to be configured here because tone()
              // can configure the required pin behavior itself.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  tone(speaker, 1000); // Generates a 1000 Hz tone on pin 8.
                       // The frequency controls the pitch.
                       // Higher numbers produce higher-pitched tones.

  delay(500); // Keeps the tone playing for 500 milliseconds.

  noTone(speaker); // Stops the tone on pin 8.

  delay(500); // Waits 500 milliseconds while the speaker is silent.

} // Ends loop().
  // The test tone starts again when loop() repeats.
`
},

"button-test":{
  title:"Button Test — Explanation",
  text:"Explaining how to test a button and print its state.",
  filename:"button-test-explanation",
  code:`

int button = 2; // Stores digital pin 2 as the button input pin.


void setup(){ // Starts setup().

  Serial.begin(9600); // Starts Serial communication with the PC.

  pinMode(button, INPUT_PULLUP); // Configures pin 2 as an input.
                                 // Enables the internal pull-up resistor.
                                 // The input normally reads HIGH.
                                 // Pressing the button to GND makes it LOW.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  if(digitalRead(button) == LOW){ // Reads the button.
                                  // LOW means the button is pressed with INPUT_PULLUP.

    Serial.println("Pressed"); // Sends "Pressed" to the Serial Monitor.

  } // Ends the if statement.

  delay(100); // Waits 100 milliseconds before checking again.
              // This reduces how quickly messages can be printed.

} // Ends loop().
`
},

"relay-test":{
title:"Relay Test — Explanation",
text:"Explaining how an Arduino controls a relay module.",
filename:"relay-test-explanation",
code:`

int relay = 7; // Stores the relay control pin number.
// The relay module's signal/input pin is connected to Arduino pin 7.

void setup(){ // Runs once when the Arduino starts.

pinMode(relay, OUTPUT); // Sets pin 7 as an output.
// The Arduino will use this pin to control the relay.

} // setup() ends.

void loop(){ // Runs repeatedly while the Arduino is powered.

digitalWrite(relay, HIGH); // Sets pin 7 HIGH.
// On a typical active-HIGH relay module,
// this activates the relay.
// The relay makes an audible click and switches its contacts.

delay(1000); // Keeps the relay activated for 1 second.

digitalWrite(relay, LOW); // Sets pin 7 LOW.
// On a typical active-HIGH relay module,
// this deactivates the relay.
// The relay switches its contacts back.

delay(1000); // Keeps the relay deactivated for 1 second.

} // loop() ends.
// The loop starts again, so the relay repeatedly switches
// ON for 1 second and OFF for 1 second.
`
},

"sensor-test":{
  title:"Sensor Test — Explanation",
  text:"Explaining how to read an analog sensor and display its value.",
  filename:"sensor-test-explanation",
  code:`

int sensor = A0; // Stores analog pin A0 as the sensor input.


void setup(){ // Starts setup().

  Serial.begin(9600); // Starts Serial communication at 9600 baud.
                      // Sensor readings can then be viewed on the Serial Monitor.

} // Ends setup().


void loop(){ // Starts the repeating loop.

  int value = analogRead(sensor); // Reads the analog sensor value from A0.
                                  // On an Arduino Uno the normal result is between 0 and 1023.
                                  // The exact meaning depends on the sensor being connected.

  Serial.println(value); // Sends the sensor value to the Serial Monitor.

  delay(500); // Waits 500 milliseconds before reading the sensor again.

} // Ends loop().
  // The sensor is continuously monitored.
`
}

};






/* END FILE: Arduino example catalog */
