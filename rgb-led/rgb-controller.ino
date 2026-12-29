int red = 9;
int green = 3;
int blue = 11;
int switch1 = 6;
int num;
int num2;
float r;
float g;
float b;
void setup() {
  // put your setup code here, to run once:
  pinMode(A0, INPUT);
  pinMode(A2, INPUT);
  pinMode(11, OUTPUT);
  pinMode(3, OUTPUT);
  pinMode(9, OUTPUT);
  pinMode(6, INPUT);
  Serial.begin(9600);
}

void loop() {
  // put your main code here, to run repeatedly:
  num = analogRead(A0);
  num2 = analogRead(A2);
  r = num * 255.0 / 1023.0;
  b = num * 255.0 / 1023.0;
  g = num2 * 255.0 / 1023.0;
    if (num == 0) {
      analogWrite(blue, 10);
      analogWrite(red, 10);
    } else {
      analogWrite(green, g);
      analogWrite(red, r);
      analogWrite(blue, b);
    }
    analogWrite(3, g);
  }
