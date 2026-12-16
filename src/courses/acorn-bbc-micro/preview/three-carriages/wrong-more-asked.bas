    1 REM expect: asked for 3 carriages, and drew 4
   10 MODE 1
   20 INPUT "How many carriages",carriages%
   30 PROCengine(1,20)
   40 FOR n%=1 TO 4
   50 PROCcarriage(1+8*n%,20)
   60 NEXT
   70 PRINT TAB(0,24);
   80 END
  100 DEF PROCengine(x%,y%)
  110 PROCblock(x%,y%-3,7,2,1)
  120 PROCblock(x%+4,y%-5,3,2,1)
  130 PROCblock(x%+1,y%-4,1,1,1)
  140 PROCwheels(x%,y%-1)
  150 ENDPROC
  200 DEF PROCcarriage(x%,y%)
  210 LOCAL n%
  220 PROCblock(x%,y%-4,7,3,1)
  230 FOR n%=1 TO 5 STEP 2
  240 PROCblock(x%+n%,y%-3,1,1,2)
  250 NEXT
  260 PROCwheels(x%,y%-1)
  270 ENDPROC
  300 DEF PROCwheels(x%,y%)
  310 PRINT TAB(x%+1,y%);"O";TAB(x%+5,y%);"O"
  320 ENDPROC
  400 DEF PROCblock(x%,y%,w%,h%,c%)
  410 LOCAL n%
  420 COLOUR 128+c%
  430 FOR n%=0 TO h%-1:PRINT TAB(x%,y%+n%);SPC(w%):NEXT
  440 COLOUR 128
  450 ENDPROC
