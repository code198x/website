   1 REM expect: stopped counting
  10 LET n=0
  20 LET n=n+1
  30 PRINT AT 8,10;"Count ";n
  35 PAUSE 0
  40 LET k$=INKEY$
  50 PRINT AT 10,10;"Key ";k$;" "
  60 GO TO 20
