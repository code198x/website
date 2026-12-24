    1 REM expect: equals sign
   10 MODE 1
   20 polish=.025+RND(15)/1000
   30 PROCboard
   40 PROCmeter
   50 PROCslide(2+FNdistance(power%),10)
   60 PRINT TAB(0,23);
   70 END
   80 DEF FNdistance(power%)
   90 far%=power%*power%*polish
  100 DEF PROCmeter
  110 PRINT TAB(0,21);"                                       "
  120 power%=0
  130 way%=1
  140 *FX 15,1
  150 REPEAT
  160 IF way%=1 THEN COLOUR 129 ELSE COLOUR 128
  170 PRINT TAB(power%,21);" "
  180 COLOUR 128
  190 power%=power%+way%
  200 IF power%=0 OR power%=38 THEN way%=-way%
  210 key%=INKEY(2)
  220 UNTIL key%<>-1
  230 ENDPROC
  240 DEF PROCslide(end%,y%)
  250 LOCAL x%
  260 x%=2
  270 REPEAT
  280 PROCrow(y%)
  290 IF x%<39 THEN PROCcoin(x%,y%)
  300 PROCwait(40/(end%-x%+4))
  310 x%=x%+1
  320 UNTIL x%>end% OR x%>39
  330 ENDPROC
  340 DEF PROCwait(t%)
  350 TIME=0
  360 REPEAT UNTIL TIME>=t%
  370 ENDPROC
  380 DEF PROCboard
  390 PRINT TAB(12,1);"SHOVE HA'PENNY"
  400 FOR x%=1 TO 5
  410 PRINT TAB(10+5*x%,5);x%
  420 NEXT
  430 FOR y%=7 TO 16
  440 PROCrow(y%)
  450 NEXT
  460 ENDPROC
  470 DEF PROCrow(y%)
  480 LOCAL x%
  490 COLOUR 130
  500 PRINT TAB(2,y%);"           "
  510 FOR x%=14 TO 34 STEP 5
  520 PRINT TAB(x%,y%);"    "
  530 NEXT
  540 COLOUR 128
  550 FOR x%=13 TO 38 STEP 5
  560 PRINT TAB(x%,y%);" "
  570 NEXT
  580 ENDPROC
  590 DEF PROCcoin(x%,y%)
  600 COLOUR 130
  610 COLOUR 0
  620 PRINT TAB(x%,y%);"O"
  630 COLOUR 128
  640 COLOUR 3
  650 ENDPROC
