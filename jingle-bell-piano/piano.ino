int l1=12;
int l2=10;
int l3=8;
int l4=6;
int l5=4;
int buzz = 3;
int E =329;
int G=392;
int C=261;
int D=293;
int F=349;
void setup()
{
  pinMode(buzz,OUTPUT);
  pinMode(l1,INPUT_PULLUP);
  pinMode(l2,INPUT_PULLUP);
  pinMode(l3,INPUT_PULLUP);
  pinMode(l4,INPUT_PULLUP);
  pinMode(l5,INPUT_PULLUP);
  pinMode(2,INPUT_PULLUP);
}
void noteE(int ms)
{
 tone(buzz,E);
 delay(ms);
 noTone(buzz);
 delay(ms);
}
void noteG(int ms)
{
 tone(buzz,G);
 delay(ms);
 noTone(buzz);
 delay(ms);
}
void noteC(int ms)
{
 tone(buzz,C);
 delay(ms);
 noTone(buzz);
 delay(ms);
}
void noteD(int ms)
{
 tone(buzz,D);
 delay(ms);
 noTone(buzz);
 delay(ms);
}
void noteF(int ms)
{
 tone(buzz,F);
 delay(ms);
 noTone(buzz);
 delay(ms);
}
void loop()
{
  if (digitalRead(l1)==LOW)
  { tone(buzz,E); }
  else if (digitalRead(l2)==LOW)
  { tone(buzz,G); }
  else if (digitalRead(l3)==LOW)
  { tone(buzz,C); }
  else if (digitalRead(l4)==LOW)
  { tone(buzz,D); }
  else if (digitalRead(l5)==LOW)
  { tone(buzz,F); }
  else
  { noTone(buzz); }

  if (digitalRead(2)==LOW)
  {
    noteE(500);
    noteE(500);
    noteE(1000);
    noteE(500);
    noteE(500);
    noteE(1000);
    delay(500);
    noteE(500);
    noteG(500);
    noteC(500);
    noteD(500);
    noteE(2000);
    noteF(500);
    noteF(500);
    noteF(500);
    noteF(500);
    noteF(500);
    noteE(500);
    noteE(500);
    noteE(500);
    noteG(500);
    noteG(500);
    noteF(500);
    noteD(500);
    noteC(2000);
  }
}
