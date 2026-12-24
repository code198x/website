    1 REM expect: column 2 
   10 MODE 1
   20 polish=.025+RND(15)/1000
   30 PROCboard
   40 PROCmeter
   50 end%=2+FNdistance(power%)
   60 PROCslide(end%,10)
   70 PRINT TAB(0,19);"Score: ";FNscore(end%)
   80 PRINT TAB(0,23);
   90 END
  100 DEF FNscore(x%)
  110 =-5
  120 DEF FNdistance(power%)=INT(power%*power%*polish)
  130 DEF PROCmeter
  140 PRINT TAB(0,21);"                                       "
  150 power%=0
  160 way%=1
  170 *FX 15,1
  180 REPEAT
  190 IF way%=1 THEN COLOUR 129 ELSE COLOUR 128
  200 PRINT TAB(power%,21);" "
  210 COLOUR 128
  220 power%=power%+way%
  230 IF power%=0 OR power%=38 THEN way%=-way%
  240 key%=INKEY(2)
  250 UNTIL key%<>-1
  260 ENDPROC
  270 DEF PROCslide(end%,y%)
  280 LOCAL x%
  290 x%=2
  300 REPEAT
  310 PROCrow(y%)
  320 IF x%<39 THEN PROCcoin(x%,y%)
  330 PROCwait(40/(end%-x%+4))
  340 x%=x%+1
  350 UNTIL x%>end% OR x%>39
  360 ENDPROC
  370 DEF PROCwait(t%)
  380 TIME=0
  390 REPEAT UNTIL TIME>=t%
  400 ENDPROC
  410 DEF PROCboard
  420 PRINT TAB(12,1);"SHOVE HA'PENNY"
  430 FOR x%=1 TO 5
  440 PRINT TAB(10+5*x%,5);x%
  450 NEXT
  460 FOR y%=7 TO 16
  470 PROCrow(y%)
  480 NEXT
  490 ENDPROC
  500 DEF PROCrow(y%)
  510 LOCAL x%
  520 COLOUR 130
  530 PRINT TAB(2,y%);"           "
  540 FOR x%=14 TO 34 STEP 5
  550 PRINT TAB(x%,y%);"    "
  560 NEXT
  570 COLOUR 128
  580 FOR x%=13 TO 38 STEP 5
  590 PRINT TAB(x%,y%);" "
  600 NEXT
  610 ENDPROC
  620 DEF PROCcoin(x%,y%)
  630 COLOUR 130
  640 COLOUR 0
  650 PRINT TAB(x%,y%);"O"
  660 COLOUR 128
  670 COLOUR 3
  680 ENDPROC
