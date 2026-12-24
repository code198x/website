    1 REM expect: only one carriage
   10 MODE 1
   20 PROCrails
   30 PROCengine
   40 PROCcarriage(9,16)
   50 PRINT TAB(0,24);
   60 END
   70 DEF PROCrails
   80 FOR n%=0 TO 39
   90 PRINT TAB(n%,20);"="
  100 NEXT
  110 ENDPROC
  120 DEF PROCengine
  130 COLOUR 129
  140 PRINT TAB(5,15);"   "
  150 PRINT TAB(5,16);"   "
  160 PRINT TAB(2,16);" "
  170 PRINT TAB(1,17);"       "
  180 PRINT TAB(1,18);"       "
  190 COLOUR 128
  200 PRINT TAB(2,19);"O   O"
  210 ENDPROC
  220 DEF PROCcarriage(x%,y%)
  230 COLOUR 129
  240 PRINT TAB(x%,y%);"       "
  250 PRINT TAB(x%,y%+1);"       "
  260 PRINT TAB(x%,y%+2);"       "
  270 COLOUR 128
  280 PRINT TAB(x%+1,y%+3);"O   O"
  290 ENDPROC
