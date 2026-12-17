   1 REM expect: never showed p
  10 LET n=0
  15 LET k$=INKEY$
  20 LET n=n+1
  30 PRINT AT 8,10;"Count ";n
  50 PRINT AT 10,10;"Key ";k$;" "
  60 GO TO 20
