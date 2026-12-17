  10 BORDER 0: PAPER 1: INK 7: CLS
  20 FOR r=16 TO 21
  30 PRINT AT r,0; PAPER 4;"                                "
  40 NEXT r
  50 LET x=4
  60 PRINT AT 15,x;"A"
  70 LET k$=INKEY$
  80 PRINT AT 15,x;" "
  90 IF k$="p" THEN LET x=x+1
 100 IF k$="o" THEN LET x=x-1
 130 PRINT AT 15,x;"A"
 150 FOR d=1 TO 15
 160 NEXT d
 170 GO TO 70
