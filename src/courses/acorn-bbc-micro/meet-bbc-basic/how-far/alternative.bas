   10 MODE 1
   20 polish=.025+RND(15)/1000
   30 PROCboard
   40 PROCmeter
   50 PROCslide(2+FNdistance(power%),10)
   60 PRINT TAB(0,23);
   70 END
   80 DEF FNdistance(force%)
   90 LOCAL far
  100 far=force%^2*polish
  110 =far
  120 DEF PROCmeter
  130 PRINT TAB(0,21);"                                       "
  140 power%=0
  150 way%=1
  160 *FX 15,1
  170 REPEAT
  180 IF way%=1 THEN COLOUR 129 ELSE COLOUR 128
  190 PRINT TAB(power%,21);" "
  200 COLOUR 128
  210 power%=power%+way%
  220 IF power%=0 OR power%=38 THEN way%=-way%
  230 key%=INKEY(2)
  240 UNTIL key%<>-1
  250 ENDPROC
  260 DEF PROCslide(end%,y%)
  270 LOCAL x%
  280 x%=2
  290 REPEAT
  300 PROCrow(y%)
  310 IF x%<39 THEN PROCcoin(x%,y%)
  320 PROCwait(40/(end%-x%+4))
  330 x%=x%+1
  340 UNTIL x%>end% OR x%>39
  350 ENDPROC
  360 DEF PROCwait(t%)
  370 TIME=0
  380 REPEAT UNTIL TIME>=t%
  390 ENDPROC
  400 DEF PROCboard
  410 PRINT TAB(12,1);"SHOVE HA'PENNY"
  420 FOR x%=1 TO 5
  430 PRINT TAB(10+5*x%,5);x%
  440 NEXT
  450 FOR y%=7 TO 16
  460 PROCrow(y%)
  470 NEXT
  480 ENDPROC
  490 DEF PROCrow(y%)
  500 LOCAL x%
  510 COLOUR 130
  520 PRINT TAB(2,y%);"           "
  530 FOR x%=14 TO 34 STEP 5
  540 PRINT TAB(x%,y%);"    "
  550 NEXT
  560 COLOUR 128
  570 FOR x%=13 TO 38 STEP 5
  580 PRINT TAB(x%,y%);" "
  590 NEXT
  600 ENDPROC
  610 DEF PROCcoin(x%,y%)
  620 COLOUR 130
  630 COLOUR 0
  640 PRINT TAB(x%,y%);"O"
  650 COLOUR 128
  660 COLOUR 3
  670 ENDPROC
