/* Two-board projects shared with the editor. */
(function(root){
"use strict";
const catalog=[
 ["car-stick","car","Cars","Joystick drive","Steer and accelerate the car with the joystick or arrow keys."],
 ["car-buttons","car","Cars","Button drive","Use the two buttons to move forward and reverse."],
 ["car-boost","car","Cars","Joystick boost","Hold button 3 for extra speed while steering."],
 ["traffic-world","car","Shared worlds","Traffic and drift world","Drive the car with boost, brake and lights. The traffic signals run automatically."],
 ["train-rail","train","Trains","Train rail route","Drive the train around the rail loop. Buttons 1, 2 and 3 boost, brake and toggle the train lights."],
 ["car-speed","car","Cars","Speed and steering","Set the maximum speed with the potentiometer and steer with the joystick."],
 ["car-route","car","Cars","Square route","Drive straight and turn repeatedly around a square."],
 ["car-park","car","Cars","Reverse and park","Practice a forward, reverse and turn sequence."],
 ["car-cruise","car","Cars","Cruise control","Adjust the cruising speed with the potentiometer."],
 ["rover-stick","rover","Rovers","Precision joystick","Drive a slower six-wheel rover with the joystick."],
 ["rover-distance","rover","Rovers","Obstacle avoidance","Change the distance control to make the rover turn."],
 ["rover-light","rover","Rovers","Light following","Follow the glowing beacon using two front light sensors."],
 ["rover-soil","rover","Rovers","Soil speed control","Adjust rover speed as the soil sensor crosses wet and dry areas."],
 ["rover-climate","rover","Rovers","Climate response","Use the DHT sensor to slow down in humid areas and curve away from heat."],
 ["rover-temperature","rover","Rovers","Temperature limit","Turn away from hot areas using the temperature sensor."],
 ["rover-speed","rover","Rovers","Terrain speed","Set rover speed with the potentiometer and turn with buttons."],
 ["rover-patrol","rover","Rovers","Patrol route","Follow a slow, wide patrol route."],
 ["arm-stick","arm","Arms","Joystick arm","Move the base and shoulder with the joystick."],
 ["arm-cargo","arm","Shared worlds","Cargo handling","Turn the wrist, grab three boxes and deliver them to the marked zone."],
 ["arm-shoulder","arm","Arms","Shoulder and elbow","Use the potentiometer to bend the shoulder and elbow together."],
 ["arm-buttons","arm","Arms","Button joint control","Raise and lower the shoulder with two buttons."],
 ["arm-gripper","arm","Arms","Gripper control","Open and close the gripper with the two buttons."],
 ["arm-sequence","arm","Arms","Pick and place","Cycle through pickup, lift and release poses."],
 ["arm-joints","arm","Arms","Joint demonstration","Watch the base, shoulder, elbow and gripper move in order."],
 ["arm-base","arm","Arms","Base rotation","Rotate the base with the potentiometer."],
 ["lights-buttons","lights","Lighting","Button lights","Switch two remote LEDs using the buttons."],
 ["lights-fade","lights","Lighting","LED brightness","Adjust the remote LED brightness with the potentiometer."],
 ["lights-sensor","lights","Lighting","Two-board sensor relay","Board A streams the dial reading to Board B, which drives two LEDs."],
 ["lights-sequence","lights","Lighting","Light sequence","Run a repeating three-light sequence."]
].map(([id,model,group,name,description])=>({id,model,group,name,description}));
const aliases={"car-game":"traffic-world","car-joystick":"car-stick",car:"car-route","car-parking":"car-park",rover:"rover-patrol","rover-joystick":"rover-stick",arm:"arm-sequence","arm-joystick":"arm-stick"};
function get(id,esp){
 const entry=catalog.find(e=>e.id===(aliases[id]||id))||catalog[0];
 const serialA="#include <SoftwareSerial.h>\nSoftwareSerial link(2, 3);\n";
 const serialB="#include <SoftwareSerial.h>\nSoftwareSerial link("+(esp?"16, 17":"2, 3")+");\n";
 const id2=entry.id;
 const sketch=(header,setup,loop,helpers="")=>header+"\nvoid setup(){\n"+setup+"\n}\n"+helpers+"\nvoid loop(){\n"+loop+"\n}\n";
 let a,b;
 if(entry.model==="car"||entry.model==="rover"||entry.model==="train"){
  const limit=entry.model==="rover"?150:235;
  const motor=(pin,dir)=>"\nvoid drive(int speed){\n  digitalWrite("+dir+", speed < 0 ? HIGH : LOW);\n  analogWrite("+pin+", abs(speed));\n}\n";
  const setup=(pin,dir)=>"  pinMode("+pin+", OUTPUT);\n  pinMode("+dir+", OUTPUT);\n  link.begin(9600);";
  let body;
  if(id2==="traffic-world"){
   body="  int boost = digitalRead(7);\n  int brake = digitalRead(8);\n  int lightButton = digitalRead(12);\n  if(lightButton && !lastLight) lightsOn = 1 - lightsOn;\n  lastLight = lightButton;\n  digitalWrite(10, boost);\n  digitalWrite(11, brake);\n  digitalWrite(13, lightsOn);\n  digitalWrite(6, digitalRead(9));\n  int throttle = map(analogRead(A2), 0, 1023, 235, -235);\n  int turn = map(analogRead(A1), 0, 1023, -90, 90);\n  if(abs(throttle) < 25) throttle = 0;\n  if(abs(turn) < 12) turn = 0;\n  if(!boost) throttle = constrain(throttle, -155, 155);\n  if(brake) throttle = 0;\n  int left = constrain(throttle + turn, -255, 255);\n  int right = constrain(throttle - turn, -255, 255);";
  }else if(id2==="car-game"||id2==="train-rail"){
   body="  int boost = digitalRead(7);\n  int brake = digitalRead(8);\n  int lightButton = digitalRead(12);\n  if(lightButton && !lastLight) lightsOn = 1 - lightsOn;\n  lastLight = lightButton;\n  digitalWrite(10, boost);\n  digitalWrite(11, brake);\n  digitalWrite(13, lightsOn);\n  int distance = pulseIn(9, HIGH) / 58;\n  digitalWrite(6, distance < 25 ? HIGH : LOW);\n  int throttle = map(analogRead(A2), 0, 1023, 235, -235);\n  if(abs(throttle) < 25) throttle = 0;\n  if(!boost) throttle = constrain(throttle, -155, 155);\n  if(brake) throttle = 0;\n";
   body+=id2==="train-rail"?"  int left = throttle;\n  int right = throttle;":"  int turn = map(analogRead(A1), 0, 1023, -90, 90);\n  if(abs(turn) < 12) turn = 0;\n  int left = constrain(throttle + turn, -255, 255);\n  int right = constrain(throttle - turn, -255, 255);";
  }else if(id2.endsWith("stick")||id2==="car-speed"||id2==="car-boost"){
   body="  int throttle = map(analogRead(A2), 0, 1023, "+limit+", -"+limit+");\n  int turn = map(analogRead(A1), 0, 1023, -90, 90);\n  if(abs(throttle) < 30) throttle = 0;\n  if(abs(turn) < 12) turn = 0;\n";
   if(id2==="car-speed")body+="  int limit = map(analogRead(A0), 0, 1023, 50, 255);\n  throttle = constrain(throttle, -limit, limit);\n";
   if(id2==="car-boost")body+="  if(!digitalRead(12)) throttle = constrain(throttle, -130, 130);\n";
   body+="  int left = constrain(throttle + turn, -255, 255);\n  int right = constrain(throttle - turn, -255, 255);";
  }else if(id2==="car-buttons"){
   body="  int speed = digitalRead(7) ? "+limit+" : digitalRead(8) ? -"+limit+" : 0;\n  int left = speed;\n  int right = speed;";
  }else if(id2==="car-cruise"){
   body="  int left = map(analogRead(A0), 0, 1023, 0, "+limit+");\n  int right = left;";
  }else if(id2==="rover-light"){
   body="  int leftLight = analogRead(A3);\n  int rightLight = analogRead(A4);\n  int correction = constrain((leftLight - rightLight) * 6, -100, 100);\n  int left = constrain(110 - correction, 0, 180);\n  int right = constrain(110 + correction, 0, 180);\n  if(leftLight > 850 && rightLight > 850){\n    left = 0;\n    right = 0;\n  }";
  }else if(id2==="rover-soil"){
   body="  int moisture = analogRead(A4);\n  int left = map(moisture, 0, 1023, 150, 55);\n  int right = left;";
  }else if(id2==="rover-climate"){
   body="  float temperature = climate.readTemperature();\n  float humidity = climate.readHumidity();\n  int left = humidity > 65 ? 75 : 125;\n  int right = left;\n  if(temperature > 32) right = 45;";
  }else if(id2==="rover-temperature"){
   body="  int temperature = analogRead(A5);\n  int left = 120;\n  int right = 120;\n  if(temperature > 716) right = 65;";
  }else if(id2==="rover-speed"){
   body="  int speed = map(analogRead(A0), 0, 1023, 0, "+limit+");\n  int left = speed;\n  int right = speed;\n  if(digitalRead(7)) left = -speed;\n  if(digitalRead(8)) right = -speed;";
  }else if(id2==="rover-distance"){
   body="  digitalWrite(7, LOW);\n  delayMicroseconds(2);\n  digitalWrite(7, HIGH);\n  delayMicroseconds(10);\n  digitalWrite(7, LOW);\n  int distance = pulseIn(8, HIGH) / 58;\n  int left = "+limit+";\n  int right = "+limit+";\n  if(distance > 0 && distance < 30) right = -"+limit+";";
  }else{
   body="  int left = "+limit+";\n  int right = "+limit+";\n  drive(left);\n  link.write(0);\n  link.write(right);\n  delay("+(id2==="rover-patrol"?2400:1600)+");\n  drive("+(id2==="car-park"?-100:limit)+");\n  link.write("+(id2==="car-park"?0:1)+");\n  link.write("+(id2==="car-park"?100:limit)+");\n  delay(650);\n  drive(0);\n  link.write(0);\n  link.write(0);\n  delay(250);";
  }
  if(!["car-route","car-park","rover-patrol"].includes(id2))
   body+="\n  drive(left);\n  link.write(right < 0 ? 1 : 0);\n  link.write(abs(right));\n  delay(40);";
  const game=id2==="car-game"||id2==="train-rail",traffic=id2==="traffic-world";
  const header=traffic||game?serialA+"int lightsOn = 0;\nint lastLight = 0;\n":id2==="rover-climate"?"#include <DHT.h>\nDHT climate(7, DHT22);\n"+serialA:serialA;
  const setupA=setup(5,4)+(traffic?"\n  pinMode(6, OUTPUT);\n  pinMode(10, OUTPUT);\n  pinMode(11, OUTPUT);\n  pinMode(13, OUTPUT);":game?"\n  pinMode(6, OUTPUT);\n  pinMode(10, OUTPUT);\n  pinMode(11, OUTPUT);\n  pinMode(13, OUTPUT);":id2==="rover-climate"?"\n  climate.begin();":"");
  a=sketch(header,setupA,body,motor(5,4));
  b=sketch(serialB,setup(esp?25:6,esp?26:4),"  if(link.available() >= 2){\n    int reverse = link.read();\n    int speed = link.read();\n    drive(reverse ? -speed : speed);\n  }\n  delay(10);",motor(esp?25:6,esp?26:4));
 }else if(entry.model==="arm"){
  const baseHeader="#include <Servo.h>\n"+serialA+"Servo base;\n";
  const jointHeader=(esp?"#include <ESP32Servo.h>\n":"#include <Servo.h>\n")+serialB+"Servo shoulder;\nServo elbow;\nServo gripper;\n";
  let control,receive;
  if(id2==="arm-stick"){
   control="  int baseAngle = map(analogRead(A1), 0, 1023, 0, 180);\n  if(digitalRead(12)) baseAngle = 90;\n  base.write(baseAngle);\n  link.write(map(analogRead(A2), 0, 1023, 180, 0));\n  if(digitalRead(7)) link.write(181);\n  if(digitalRead(8)) link.write(182);";
   receive="    if(angle == 181) gripper.write(40);\n    else if(angle == 182) gripper.write(120);\n    else if(angle <= 180){\n      shoulder.write(angle);\n      elbow.write(180 - angle);\n    }";
  }else if(id2==="arm-shoulder"){
   control="  base.write(90);\n  link.write(map(analogRead(A0), 0, 1023, 30, 150));";
   receive="    shoulder.write(angle);\n    elbow.write(180 - angle);\n    gripper.write(60);";
  }else if(id2==="arm-buttons"){
   control="  base.write(90);\n  if(digitalRead(7)) link.write(140);\n  else if(digitalRead(8)) link.write(40);";
   receive="    shoulder.write(angle);\n    elbow.write(90);\n    gripper.write(60);";
  }else if(id2==="arm-gripper"){
   control="  base.write(90);\n  if(digitalRead(7)) link.write(120);\n  else if(digitalRead(8)) link.write(40);";
   receive="    shoulder.write(90);\n    elbow.write(90);\n    gripper.write(angle);";
  }else if(id2==="arm-base"){
   control="  base.write(map(analogRead(A0), 0, 1023, 0, 180));\n  link.write(90);";
   receive="    shoulder.write(90);\n    elbow.write(90);\n    gripper.write(60);";
  }else{
   control=id2==="arm-sequence"?"  base.write(45);\n  link.write(50);\n  delay(1200);\n  base.write(135);\n  link.write(120);\n  delay(1200);":"  base.write(45);\n  link.write(40);\n  delay(900);\n  base.write(90);\n  link.write(90);\n  delay(900);\n  base.write(135);\n  link.write(140);\n  delay(900);";
   receive="    shoulder.write(angle);\n    elbow.write(180 - angle);\n    gripper.write(angle);";
  }
  if(!["arm-sequence","arm-joints"].includes(id2))control+="\n  delay(50);";
  a=sketch(baseHeader,"  base.attach(9);\n  link.begin(9600);",control);
  const pins=esp?[18,19,21]:[10,11,12];
  b=sketch(jointHeader,"  shoulder.attach("+pins[0]+");\n  elbow.attach("+pins[1]+");\n  gripper.attach("+pins[2]+");\n  link.begin(9600);","  if(link.available()){\n    int angle = link.read();\n"+receive+"\n  }\n  delay(10);");
  if(id2==="arm-joints"||id2==="arm-sequence"){
   const steps=id2==="arm-joints"
    ?[[45,181,120],[90,182,60],[135,183,120],[90,183,40]]
    :[[45,181,55],[45,183,40],[45,183,120],[90,181,110],[135,181,70],[135,183,40]];
   control=steps.map(([base,channel,angle])=>"  base.write("+base+");\n  link.write("+channel+");\n  link.write("+angle+");\n  delay(900);").join("\n");
   const pins=esp?[18,19,21]:[10,11,12];
   a=sketch(baseHeader,"  base.attach(9);\n  link.begin(9600);",control);
   b=sketch(jointHeader,"  shoulder.attach("+pins[0]+");\n  elbow.attach("+pins[1]+");\n  gripper.attach("+pins[2]+");\n  link.begin(9600);",
    "  if(link.available() >= 2){\n    int joint = link.read();\n    int angle = link.read();\n    if(joint == 181) shoulder.write(angle);\n    if(joint == 182) elbow.write(angle);\n    if(joint == 183) gripper.write(angle);\n  }\n  delay(10);");
  }
  if(id2==="arm-cargo"){
   a=sketch(baseHeader+"int baseAngle = 90;\nint shoulderAngle = 90;\nint elbowAngle = 90;\nint wristAngle = 90;\n","  base.attach(9);\n  pinMode(13, OUTPUT);\n  link.begin(9600);",
    "  int rawX = analogRead(A1);\n  int rawY = analogRead(A2);\n  int dx = 0;\n  int dy = 0;\n  if(rawX < 440 || rawX > 580) dx = map(rawX, 0, 1023, -3, 3);\n  if(rawY < 440 || rawY > 580) dy = map(rawY, 0, 1023, -3, 3);\n  if(digitalRead(12)){\n    elbowAngle = constrain(elbowAngle + dy, 0, 180);\n    wristAngle = constrain(wristAngle + dx, 0, 180);\n  }else{\n    baseAngle = constrain(baseAngle + dx, 0, 180);\n    shoulderAngle = constrain(shoulderAngle + dy, 0, 180);\n  }\n  digitalWrite(13, analogRead(A5) < 200 ? HIGH : LOW);\n  base.write(baseAngle);\n  link.write(181);\n  link.write(shoulderAngle);\n  link.write(182);\n  link.write(elbowAngle);\n  link.write(184);\n  link.write(wristAngle);\n  if(digitalRead(7)){\n    link.write(183);\n    link.write(40);\n  }\n  if(digitalRead(8)){\n    link.write(183);\n    link.write(140);\n  }\n  delay(60);");
   b=sketch(jointHeader+"Servo wrist;\n","  shoulder.attach("+pins[0]+");\n  elbow.attach("+pins[1]+");\n  gripper.attach("+pins[2]+");\n  wrist.attach("+(esp?22:13)+");\n  link.begin(9600);",
    "  if(link.available() >= 2){\n    int joint = link.read();\n    int angle = link.read();\n    if(joint == 181) shoulder.write(angle);\n    if(joint == 182) elbow.write(angle);\n    if(joint == 183) gripper.write(angle);\n    if(joint == 184) wrist.write(angle);\n  }\n  delay(5);");
  }

 }else{
  const p=esp?[22,23]:id2==="lights-fade"||id2==="lights-sensor"?[10,11]:[12,11];
  let body;
  if(id2==="lights-buttons")body="  int first = digitalRead(7);\n  int second = digitalRead(8);\n  digitalWrite(13, digitalRead(12) ? HIGH : LOW);\n  link.write(first ? 255 : 0);\n  link.write(second ? 255 : 0);\n  delay(30);";
  else if(id2==="lights-sensor")body="  int level = map(analogRead(A0), 0, 1023, 0, 255);\n  link.write(level);\n  link.write(level > 127 ? 255 : 0);\n  delay(30);";
  else if(id2==="lights-fade")body="  int level = map(analogRead(A0), 0, 1023, 0, 255);\n  analogWrite(5, level);\n  link.write(level);\n  link.write(255 - level);\n  delay(30);";
  else body="  digitalWrite(13, HIGH);\n  link.write(0);\n  link.write(0);\n  delay(500);\n  digitalWrite(13, LOW);\n  link.write(255);\n  link.write(0);\n  delay(500);\n  link.write(0);\n  link.write(255);\n  delay(500);";
  a=sketch(serialA,"  pinMode("+ (id2==="lights-fade"?5:13) +", OUTPUT);\n  link.begin(9600);",body);
  b=sketch(serialB,"  pinMode("+p[0]+", OUTPUT);\n  pinMode("+p[1]+", OUTPUT);\n  link.begin(9600);","  if(link.available() >= 2){\n    analogWrite("+p[0]+", link.read());\n    analogWrite("+p[1]+", link.read());\n  }\n  delay(10);");
 }
 return {...entry,sketches:[a,b]};
}
root.WorkbenchTemplates={catalog,get};
})(typeof window!=="undefined"?window:globalThis);
