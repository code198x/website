    1 REM expect: polish
   10 MODE 1
   20 polish=.025+RND(15)/1000
   30 PROCboard
   40 PROCmeter
   50 PROCslide(2+FNdistance(power%),10)
   60 PRINT TAB(0,23);
   70 END
   80 DEF FNdistance(power%)=INT(power%*power%*.03125)
   90 DEF PROCmeter
  100 PRINT TAB(0,21);"                                       "
  110 power%=0
  120 way%=1
  130 *FX 15,1
  140 REPEAT
  150 IF way%=1 THEN COLOUR 129 ELSE COLOUR 128
  160 PRINT TAB(power%,21);" "
  170 COLOUR 128
  180 power%=power%+way%
  190 IF power%=0 OR power%=38 THEN way%=-way%
  200 key%=INKEY(2)
  210 UNTIL key%<>-1
  220 ENDPROC
  230 DEF PROCslide(end%,y%)
  240 LOCAL x%
  250 x%=2
  260 REPEAT
  270 PROCrow(y%)
  280 IF x%<39 THEN PROCcoin(x%,y%)
  290 PROCwait(40/(end%-x%+4))
  300 x%=x%+1
  310 UNTIL x%>end% OR x%>39
  320 ENDPROC
  330 DEF PROCwait(t%)
  340 TIME=0
  350 REPEAT UNTIL TIME>=t%
  360 ENDPROC
  370 DEF PROCboard
  380 PRINT TAB(12,1);"SHOVE HA'PENNY"
  390 FOR x%=1 TO 5
  400 PRINT TAB(10+5*x%,5);x%
  410 NEXT
  420 FOR y%=7 TO 16
  430 PROCrow(y%)
  440 NEXT
  450 ENDPROC
  460 DEF PROCrow(y%)
  470 LOCAL x%
  480 COLOUR 130
  490 PRINT TAB(2,y%);"           "
  500 FOR x%=14 TO 34 STEP 5
  510 PRINT TAB(x%,y%);"    "
  520 NEXT
  530 COLOUR 128
  540 FOR x%=13 TO 38 STEP 5
  550 PRINT TAB(x%,y%);" "
  560 NEXT
  570 ENDPROC
  580 DEF PROCcoin(x%,y%)
  590 COLOUR 130
  600 COLOUR 0
  610 PRINT TAB(x%,y%);"O"
  620 COLOUR 128
  630 COLOUR 3
  640 ENDPROC
