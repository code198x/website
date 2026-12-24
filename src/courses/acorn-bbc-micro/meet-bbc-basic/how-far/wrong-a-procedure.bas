    1 REM expect: No such FN/PROC
   10 MODE 1
   20 polish=.025+RND(15)/1000
   30 PROCboard
   40 PROCmeter
   50 PROCslide(2+FNdistance(power%),10)
   60 PRINT TAB(0,23);
   70 END
   80 DEF PROCdistance(power%)
   90 far%=power%*power%*polish
  100 ENDPROC
  110 DEF PROCmeter
  120 PRINT TAB(0,21);"                                       "
  130 power%=0
  140 way%=1
  150 *FX 15,1
  160 REPEAT
  170 IF way%=1 THEN COLOUR 129 ELSE COLOUR 128
  180 PRINT TAB(power%,21);" "
  190 COLOUR 128
  200 power%=power%+way%
  210 IF power%=0 OR power%=38 THEN way%=-way%
  220 key%=INKEY(2)
  230 UNTIL key%<>-1
  240 ENDPROC
  250 DEF PROCslide(end%,y%)
  260 LOCAL x%
  270 x%=2
  280 REPEAT
  290 PROCrow(y%)
  300 IF x%<39 THEN PROCcoin(x%,y%)
  310 PROCwait(40/(end%-x%+4))
  320 x%=x%+1
  330 UNTIL x%>end% OR x%>39
  340 ENDPROC
  350 DEF PROCwait(t%)
  360 TIME=0
  370 REPEAT UNTIL TIME>=t%
  380 ENDPROC
  390 DEF PROCboard
  400 PRINT TAB(12,1);"SHOVE HA'PENNY"
  410 FOR x%=1 TO 5
  420 PRINT TAB(10+5*x%,5);x%
  430 NEXT
  440 FOR y%=7 TO 16
  450 PROCrow(y%)
  460 NEXT
  470 ENDPROC
  480 DEF PROCrow(y%)
  490 LOCAL x%
  500 COLOUR 130
  510 PRINT TAB(2,y%);"           "
  520 FOR x%=14 TO 34 STEP 5
  530 PRINT TAB(x%,y%);"    "
  540 NEXT
  550 COLOUR 128
  560 FOR x%=13 TO 38 STEP 5
  570 PRINT TAB(x%,y%);" "
  580 NEXT
  590 ENDPROC
  600 DEF PROCcoin(x%,y%)
  610 COLOUR 130
  620 COLOUR 0
  630 PRINT TAB(x%,y%);"O"
  640 COLOUR 128
  650 COLOUR 3
  660 ENDPROC
