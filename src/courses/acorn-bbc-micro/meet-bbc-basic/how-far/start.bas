   10 MODE 1
   20 polish=.025+RND(15)/1000
   30 PROCboard
   40 PROCmeter
   50 PROCslide(2+power%,10)
   60 PRINT TAB(0,23);
   70 END
   80 DEF PROCmeter
   90 PRINT TAB(0,21);"                                       "
  100 power%=0
  110 way%=1
  120 *FX 15,1
  130 REPEAT
  140 IF way%=1 THEN COLOUR 129 ELSE COLOUR 128
  150 PRINT TAB(power%,21);" "
  160 COLOUR 128
  170 power%=power%+way%
  180 IF power%=0 OR power%=38 THEN way%=-way%
  190 key%=INKEY(2)
  200 UNTIL key%<>-1
  210 ENDPROC
  220 DEF PROCslide(end%,y%)
  230 LOCAL x%
  240 x%=2
  250 REPEAT
  260 PROCrow(y%)
  270 IF x%<39 THEN PROCcoin(x%,y%)
  280 PROCwait(40/(end%-x%+4))
  290 x%=x%+1
  300 UNTIL x%>end% OR x%>39
  310 ENDPROC
  320 DEF PROCwait(t%)
  330 TIME=0
  340 REPEAT UNTIL TIME>=t%
  350 ENDPROC
  360 DEF PROCboard
  370 PRINT TAB(12,1);"SHOVE HA'PENNY"
  380 FOR x%=1 TO 5
  390 PRINT TAB(10+5*x%,5);x%
  400 NEXT
  410 FOR y%=7 TO 16
  420 PROCrow(y%)
  430 NEXT
  440 ENDPROC
  450 DEF PROCrow(y%)
  460 LOCAL x%
  470 COLOUR 130
  480 PRINT TAB(2,y%);"           "
  490 FOR x%=14 TO 34 STEP 5
  500 PRINT TAB(x%,y%);"    "
  510 NEXT
  520 COLOUR 128
  530 FOR x%=13 TO 38 STEP 5
  540 PRINT TAB(x%,y%);" "
  550 NEXT
  560 ENDPROC
  570 DEF PROCcoin(x%,y%)
  580 COLOUR 130
  590 COLOUR 0
  600 PRINT TAB(x%,y%);"O"
  610 COLOUR 128
  620 COLOUR 3
  630 ENDPROC
