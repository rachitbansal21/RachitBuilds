int resistance;
int F_resist;
int red = 12;
int green = 9;

void setup() {
  Serial.begin(9600);
  pinMode(6, OUTPUT);
  pinMode(A0, INPUT);
  pinMode(2, OUTPUT);
  pinMode(red, OUTPUT);
  pinMode(green, OUTPUT);
}

void loop() {
  resistance = analogRead(A0);
  F_resist = resistance / 4;
  analogWrite(6, F_resist);
  Serial.println(resistance);

  if (resistance < 300) {
    digitalWrite(2, HIGH);
    digitalWrite(red, HIGH);
    digitalWrite(green, LOW);
  } else {
    digitalWrite(2, LOW);
    digitalWrite(red, LOW);
    digitalWrite(green, HIGH);
  }
}
