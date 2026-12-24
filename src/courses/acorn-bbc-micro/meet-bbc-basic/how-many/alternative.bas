   10 MODE 1
   20 PROCrails
   30 PROCengine
   40 PRINT TAB(0,2);
   50 INPUT "Carriages",a
   60 FOR c%=9 TO 1+8*a STEP 8:PROCcarriage(c%,16):NEXT
   70 PRINT TAB(0,24);
   80 END
   90 DEF PROCrails
  100 FOR n%=0 TO 39
  110 PRINT TAB(n%,20);"="
  120 NEXT
  130 ENDPROC
  140 DEF PROCengine
  150 COLOUR 129
  160 PRINT TAB(5,15);"   "
  170 PRINT TAB(5,16);"   "
  180 PRINT TAB(2,16);" "
  190 PRINT TAB(1,17);"       "
  200 PRINT TAB(1,18);"       "
  210 COLOUR 128
  220 PRINT TAB(2,19);"O   O"
  230 ENDPROC
  240 DEF PROCcarriage(x%,y%)
  250 COLOUR 129
  260 PRINT TAB(x%,y%);"       "
  270 PRINT TAB(x%,y%+1);"       "
  280 PRINT TAB(x%,y%+2);"       "
  290 COLOUR 128
  300 PRINT TAB(x%+1,y%+3);"O   O"
  310 ENDPROC
