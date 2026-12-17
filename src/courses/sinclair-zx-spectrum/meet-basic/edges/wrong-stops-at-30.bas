   1 REM expect: column 30
  10 BORDER 0: PAPER 1: INK 7: CLS
  20 FOR r=16 TO 21
  30 PRINT AT r,0; PAPER 4;"                                "
  40 NEXT r
  50 LET x=4
  60 PRINT AT 15,x;"A"
  70 LET k$=INKEY$
  80 LET n=x
  90 IF k$="p" THEN LET n=x+1
 100 IF k$="o" THEN LET n=x-1
 110 IF n<0 THEN LET n=0
 120 IF n>30 THEN LET n=30
 130 PRINT AT 15,x;" ";AT 15,n;"A"
 140 LET x=n
 150 FOR d=1 TO 15
 160 NEXT d
 170 GO TO 70
