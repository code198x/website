  10 REM Keep Moving: a walker that never waits
  20 BORDER 5: PAPER 0: INK 7: CLS
  30 FOR c=0 TO 31
  40 PRINT AT 3,c; INK 5;CHR$ 131;AT 18,c;CHR$ 140
  50 NEXT c
  60 PRINT AT 1,0;"Steps: 127";AT 1,22; INK 6; BRIGHT 1;"O"; INK 7;" lamp"
  70 PRINT AT 10,14; INK 4; BRIGHT 1;"@"
  80 PRINT AT 10,11; INK 4;".";AT 10,12;".";AT 10,13;"."
  90 PRINT AT 20,4; INK 5;"O and P to walk"
 999 GO TO 999
