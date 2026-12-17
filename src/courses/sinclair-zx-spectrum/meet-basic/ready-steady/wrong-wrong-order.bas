   1 REM expect: as soon as P was let go
  10 BORDER 0: PAPER 1: INK 7: CLS
  20 FOR r=16 TO 21
  30 PRINT AT r,0; PAPER 4;"                                "
  40 NEXT r
  50 LET x=0
  60 PRINT AT 15,x;"A"
  70 PRINT AT 3,14; PAPER 6; BRIGHT 1;"    "
  80 PRINT AT 8,5;"Press a key to set off"
  90 IF INKEY$="" THEN GO TO 90
 100 IF INKEY$<>"" THEN GO TO 100
 110 PRINT AT 8,5;"                      "
 120 LET k$=INKEY$
 130 LET n=x+(k$="p")-(k$="o")
 140 IF n<0 THEN LET n=0
 150 IF n>31 THEN LET n=31
 160 PRINT AT 15,x;" ";AT 15,n;"A"
 170 LET x=n
 180 PRINT AT 3,14; PAPER 6; BRIGHT (x=0 OR x=31);"    "
 190 FOR d=1 TO 15
 200 NEXT d
 210 IF x=31 THEN GO TO 10
 220 GO TO 120
