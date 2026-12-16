   1 REM expect: no greeting
  10 BORDER 1: PAPER 1: INK 7: CLS
  20 LET h=16
  30 PRINT AT 2,25; INK 6; BRIGHT 1;"O"
  40 PRINT AT h,0; INK 5;"--------------------------------"
  50 FOR c=0 TO 31
  60 PRINT AT h+1,c; INK 5;"~"
  70 NEXT c
  80 PRINT AT h-1,4;"<=>"
  90 PRINT AT h-1,12;"<=>"
 110 FOR r=7 TO h-1
 120 PRINT AT r,20;CHR$ 143;CHR$ 143
 130 NEXT r
 140 PRINT AT 9,20; PAPER 1; INK 6; BRIGHT 1; FLASH 1;CHR$ 143
