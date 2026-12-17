   1 REM expect: still on the screen
  10 LET n=0
  20 LET n=n+1
  30 PRINT AT 8,10;"Count ";n
  40 LET k$=INKEY$
  50 PRINT AT 10,10;"Key ";k$
  60 GO TO 20
