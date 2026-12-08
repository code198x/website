   1 REM expect: 0 to 31
  10 LET h=15
  20 PRINT AT h,0;"--------------------------------"
  30 FOR c=0 TO 32
  40 PRINT AT h+1,c;"~"
  50 NEXT c
