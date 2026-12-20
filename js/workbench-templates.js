/* Shared two-board examples for Editor v1 and the workbench. */
(function(root){
"use strict";
const catalog=[
  {id:"arm",model:"arm",name:"Robot arm · automatic",description:"Four joints alternate between two poses."},
  {id:"arm-shoulder",model:"arm",name:"Arm · shoulder and elbow",description:"Sweep the shoulder while the elbow bends in the opposite direction. The base and gripper stay fixed."},
  {id:"arm-joints",model:"arm",name:"Arm · individual joints",description:"Move the shoulder, elbow and gripper in sequence so each joint is easy to observe."},
  {id:"arm-sequence",model:"arm",name:"Robot arm · pick and place",description:"Move through pickup, lift and release poses."},
  {id:"arm-joystick",model:"arm",name:"Robot arm · joystick",description:"Move the joystick on board A to control the base and the other joints."},
  {id:"car",model:"car",name:"Robot car · square route",description:"Drive straight, turn, and repeat on the flat world."},
  {id:"car-parking",model:"car",name:"Robot car · reverse and park",description:"Drive forward, reverse and turn into a parking position."},
  {id:"car-joystick",model:"car",name:"Robot car · joystick drive",description:"Use the joystick on board A to steer and change speed."},
  {id:"rover",model:"rover",name:"Rover · patrol route",description:"A slower rover alternates wide turns and straight sections."},
  {id:"rover-distance",model:"rover",name:"Rover · distance avoidance",description:"Use the distance sensor on board A to change direction."},
  {id:"rover-joystick",model:"rover",name:"Rover · joystick drive",description:"Drive the rover with the joystick on board A at reduced speed."}
];
function get(id,esp32){
  const entry=catalog.find(e=>e.id===id)||catalog[0];
  const rightPin=esp32?25:6, rightDir=esp32?26:4;
  const jointPins=esp32?[18,19,21]:[10,11,12];
  const servoHeader=esp32?"#include <ESP32Servo.h>":"#include <Servo.h>";
  const serialHeader="#include <SoftwareSerial.h>";
  const serialA="SoftwareSerial link(2, 3);";
  const serialB=esp32?"SoftwareSerial link(16, 17);":"SoftwareSerial link(2, 3);";
  let a,b;
  if(entry.model==="arm"){
    const joystick=entry.id==="arm-joystick";
    a= `#include <Servo.h>
${joystick?serialHeader:""}

Servo base;
${joystick?serialA:""}

void setup(){
  base.attach(9);
  ${joystick?"link.begin(9600);":""}
}

void loop(){
${joystick?`  int x = analogRead(A1);
  int y = analogRead(A2);
  base.write(map(x, 0, 1023, 0, 180));
  link.write(map(y, 0, 1023, 0, 180));
  delay(50);`:`  base.write(45);
  delay(1000);
  base.write(135);
  delay(1000);`}
}`;
    b= `${servoHeader}
${joystick?serialHeader:""}

Servo shoulder;
Servo elbow;
Servo gripper;
${joystick?serialB:""}

void setup(){
  shoulder.attach(${jointPins[0]});
  elbow.attach(${jointPins[1]});
  gripper.attach(${jointPins[2]});
  ${joystick?"link.begin(9600);":""}
}

void loop(){
${joystick?`  if(link.available()){
    int angle = link.read();
    shoulder.write(angle);
    elbow.write(180 - angle);
    gripper.write(angle > 100 ? 120 : 40);
  }
  delay(20);`:`  shoulder.write(60);
  elbow.write(120);
  gripper.write(40);
  delay(1000);
  shoulder.write(110);
  elbow.write(70);
  gripper.write(120);
  delay(1000);`}
}`;
    if(entry.id==="arm-sequence"){
      a=a.replaceAll("delay(1000)","delay(2000)");
      b=b.replace("shoulder.write(60);\n  elbow.write(120);\n  gripper.write(40);\n  delay(1000);\n  shoulder.write(110);\n  elbow.write(70);\n  gripper.write(120);\n  delay(1000);","shoulder.write(60);\n  elbow.write(120);\n  gripper.write(120);\n  delay(500);\n  gripper.write(40);\n  delay(1500);\n  shoulder.write(110);\n  elbow.write(70);\n  delay(1000);\n  gripper.write(120);\n  delay(1000);");
    }
    if(entry.id==="arm-shoulder"){
      a=a.replace("base.write(45);\n  delay(1000);\n  base.write(135);\n  delay(1000);","base.write(90);\n  delay(100);");
      b=b.replace("shoulder.write(60);\n  elbow.write(120);\n  gripper.write(40);\n  delay(1000);\n  shoulder.write(110);\n  elbow.write(70);\n  gripper.write(120);\n  delay(1000);","shoulder.write(30);\n  elbow.write(130);\n  gripper.write(60);\n  delay(1500);\n  shoulder.write(150);\n  elbow.write(50);\n  delay(1500);");
    }
    if(entry.id==="arm-joints"){
      a=a.replace("base.write(45);\n  delay(1000);\n  base.write(135);\n  delay(1000);","base.write(90);\n  delay(100);");
      b=b.replace("shoulder.write(60);\n  elbow.write(120);\n  gripper.write(40);\n  delay(1000);\n  shoulder.write(110);\n  elbow.write(70);\n  gripper.write(120);\n  delay(1000);","shoulder.write(120);\n  delay(800);\n  elbow.write(60);\n  delay(800);\n  gripper.write(120);\n  delay(800);\n  gripper.write(40);\n  elbow.write(120);\n  shoulder.write(60);\n  delay(800);");
    }
  } else {
    const joystick=entry.id.endsWith("joystick");
    const rover=entry.model==="rover";
    function motorSetup(pin,dir){return `const int motorPin = ${pin};
const int directionPin = ${dir};

void setup(){
  pinMode(motorPin, OUTPUT);
  pinMode(directionPin, OUTPUT);
`;}
    function motorFunction(){return `
void drive(int speed){
  digitalWrite(directionPin, speed < 0 ? HIGH : LOW);
  analogWrite(motorPin, abs(speed));
}
`;}
    if(joystick || entry.id==="rover-distance"){
      const limit=rover?150:255;
      a=`${serialHeader}

${serialA}

${motorSetup(5,4)}  link.begin(9600);
}
${motorFunction()}
void loop(){
  int throttle = map(analogRead(A2), 0, 1023, ${limit}, -${limit});
  int turn = map(analogRead(A1), 0, 1023, -90, 90);
  if(abs(throttle) < 30) throttle = 0;
  if(abs(turn) < 12) turn = 0;
  int left = constrain(throttle + turn, -${limit}, ${limit});
  int right = constrain(throttle - turn, -${limit}, ${limit});
  drive(left);
  link.write(right < 0 ? 1 : 0);
  link.write(abs(right));
  delay(50);
}`;
      if(entry.id==="rover-distance"){
        a=`${serialHeader}

${serialA}

${motorSetup(5,4)}  pinMode(7, OUTPUT);
  pinMode(8, INPUT);
  link.begin(9600);
}
${motorFunction()}
void loop(){
  digitalWrite(7, LOW);
  delay(1);
  digitalWrite(7, HIGH);
  delay(1);
  digitalWrite(7, LOW);
  int distance = pulseIn(8, HIGH) / 58;
  int left = distance > 0 && distance < 25 ? 130 : 150;
  int right = distance > 0 && distance < 25 ? -130 : 150;
  drive(left);
  link.write(right < 0 ? 1 : 0);
  link.write(abs(right));
  delay(100);
}`;
      }
      b=`${serialHeader}

${serialB}

${motorSetup(rightPin,rightDir)}  link.begin(9600);
}
${motorFunction()}
void loop(){
  if(link.available() >= 2){
    int reverse = link.read();
    int speed = link.read();
    drive(reverse ? -speed : speed);
  }
  delay(10);
}`;
    } else {
      const left=rover?150:200, right=rover?110:200;
      const duration=rover?2200:1600;
      const turn=rover?110:170;
      a=`${motorSetup(5,4)}}

${motorFunction()}
void loop(){
  drive(${left});
  delay(${duration});
  drive(${turn});
  delay(700);
  drive(0);
  delay(300);
}`;
      b=`${motorSetup(rightPin,rightDir)}}

${motorFunction()}
void loop(){
  drive(${right});
  delay(${duration});
  drive(-${turn});
  delay(700);
  drive(0);
  delay(300);
}`;
      if(entry.id==="car-parking"){
        a=a.replace("drive(200);","drive(180);").replace("drive(170);","drive(-100);");
        b=b.replace("drive(200);","drive(180);").replace("drive(-170);","drive(100);");
      }
    }
  }
  return {...entry,sketches:[a,b]};
}
root.WorkbenchTemplates={catalog,get};
})(typeof window!=="undefined"?window:globalThis);
