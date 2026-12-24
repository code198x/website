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
  110 LOCAL bed%
  120 bed%=(x%-8) DIV 5
  130 IF x%<13 OR x% MOD 5=3 THEN bed%=0
  140 IF x%>38 THEN bed%=-5
  150 =bed%
  160 DEF FNdistance(power%)=INT(power%*power%*polish)
  170 DEF PROCmeter
  180 PRINT TAB(0,21);"                                       "
  190 power%=0
  200 way%=1
  210 *FX 15,1
  220 REPEAT
  230 IF way%=1 THEN COLOUR 129 ELSE COLOUR 128
  240 PRINT TAB(power%,21);" "
  250 COLOUR 128
  260 power%=power%+way%
  270 IF power%=0 OR power%=38 THEN way%=-way%
  280 key%=INKEY(2)
  290 UNTIL key%<>-1
  300 ENDPROC
  310 DEF PROCslide(end%,y%)
  320 LOCAL x%
  330 x%=2
  340 REPEAT
  350 PROCrow(y%)
  360 IF x%<39 THEN PROCcoin(x%,y%)
  370 PROCwait(40/(end%-x%+4))
  380 x%=x%+1
  390 UNTIL x%>end% OR x%>39
  400 ENDPROC
  410 DEF PROCwait(t%)
  420 TIME=0
  430 REPEAT UNTIL TIME>=t%
  440 ENDPROC
  450 DEF PROCboard
  460 PRINT TAB(12,1);"SHOVE HA'PENNY"
  470 FOR x%=1 TO 5
  480 PRINT TAB(10+5*x%,5);x%
  490 NEXT
  500 FOR y%=7 TO 16
  510 PROCrow(y%)
  520 NEXT
  530 ENDPROC
  540 DEF PROCrow(y%)
  550 LOCAL x%
  560 COLOUR 130
  570 PRINT TAB(2,y%);"           "
  580 FOR x%=14 TO 34 STEP 5
  590 PRINT TAB(x%,y%);"    "
  600 NEXT
  610 COLOUR 128
  620 FOR x%=13 TO 38 STEP 5
  630 PRINT TAB(x%,y%);" "
  640 NEXT
  650 ENDPROC
  660 DEF PROCcoin(x%,y%)
  670 COLOUR 130
  680 COLOUR 0
  690 PRINT TAB(x%,y%);"O"
  700 COLOUR 128
  710 COLOUR 3
  720 ENDPROC
