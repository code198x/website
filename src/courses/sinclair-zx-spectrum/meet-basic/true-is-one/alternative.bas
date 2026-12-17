  10 BORDER 0: PAPER 1: INK 7: CLS
  20 FOR r=16 TO 21
  30 PRINT AT r,0; PAPER 4;"                                "
  40 NEXT r
  50 LET x=4
  60 PRINT AT 15,x;"A"
  70 LET k$=INKEY$
  80 LET n=x+(k$="p")-(k$="o")
  90 IF n<0 THEN LET n=0
 100 IF n>31 THEN LET n=31
 110 PRINT AT 15,x;" ";AT 15,n;"A"
 120 LET x=n
 130 PRINT AT 3,14; PAPER 6; BRIGHT 0;"    "
 132 IF x=0 THEN PRINT AT 3,14; PAPER 6; BRIGHT 1;"    "
 134 IF x=31 THEN PRINT AT 3,14; PAPER 6; BRIGHT 1;"    "
 140 FOR d=1 TO 15
 150 NEXT d
 160 GO TO 70
