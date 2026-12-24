    1 REM expect: asked for 3 carriages, and it drew 4
   10 MODE 1
   20 INPUT "How many carriages",carriages%
   30 PROCrails
   40 PROCengine
   50 FOR n%=1 TO carriages%+1
   60 PROCcarriage(1+8*n%,16)
   70 NEXT
   80 PRINT TAB(0,24);
   90 END
  100 DEF PROCrails
  110 FOR n%=0 TO 39
  120 PRINT TAB(n%,20);"="
  130 NEXT
  140 ENDPROC
  150 DEF PROCengine
  160 COLOUR 129
  170 PRINT TAB(5,15);"   "
  180 PRINT TAB(5,16);"   "
  190 PRINT TAB(2,16);" "
  200 PRINT TAB(1,17);"       "
  210 PRINT TAB(1,18);"       "
  220 COLOUR 128
  230 PRINT TAB(2,19);"O   O"
  240 ENDPROC
  250 DEF PROCcarriage(x%,y%)
  260 COLOUR 129
  270 PRINT TAB(x%,y%);"       "
  280 PRINT TAB(x%,y%+1);"       "
  290 PRINT TAB(x%,y%+2);"       "
  300 COLOUR 128
  310 PRINT TAB(x%+1,y%+3);"O   O"
  320 ENDPROC
