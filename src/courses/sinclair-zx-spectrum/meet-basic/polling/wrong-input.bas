   1 REM expect: INPUT is waiting
  10 LET n=0
  20 LET n=n+1
  30 PRINT AT 8,10;"Count ";n
  40 INPUT k$
  50 PRINT AT 10,10;"Key ";k$;" "
  60 GO TO 20
