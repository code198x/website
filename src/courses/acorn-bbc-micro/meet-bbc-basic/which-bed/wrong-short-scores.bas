    1 REM expect: short of the first line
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
  110 IF x%>38 THEN =-5
  120 IF (x%-13) MOD 5=0 THEN =0
  130 =(x%-13) DIV 5+1
  140 DEF FNdistance(power%)=INT(power%*power%*polish)
  150 DEF PROCmeter
  160 PRINT TAB(0,21);"                                       "
  170 power%=0
  180 way%=1
  190 *FX 15,1
  200 REPEAT
  210 IF way%=1 THEN COLOUR 129 ELSE COLOUR 128
  220 PRINT TAB(power%,21);" "
  230 COLOUR 128
  240 power%=power%+way%
  250 IF power%=0 OR power%=38 THEN way%=-way%
  260 key%=INKEY(2)
  270 UNTIL key%<>-1
  280 ENDPROC
  290 DEF PROCslide(end%,y%)
  300 LOCAL x%
  310 x%=2
  320 REPEAT
  330 PROCrow(y%)
  340 IF x%<39 THEN PROCcoin(x%,y%)
  350 PROCwait(40/(end%-x%+4))
  360 x%=x%+1
  370 UNTIL x%>end% OR x%>39
  380 ENDPROC
  390 DEF PROCwait(t%)
  400 TIME=0
  410 REPEAT UNTIL TIME>=t%
  420 ENDPROC
  430 DEF PROCboard
  440 PRINT TAB(12,1);"SHOVE HA'PENNY"
  450 FOR x%=1 TO 5
  460 PRINT TAB(10+5*x%,5);x%
  470 NEXT
  480 FOR y%=7 TO 16
  490 PROCrow(y%)
  500 NEXT
  510 ENDPROC
  520 DEF PROCrow(y%)
  530 LOCAL x%
  540 COLOUR 130
  550 PRINT TAB(2,y%);"           "
  560 FOR x%=14 TO 34 STEP 5
  570 PRINT TAB(x%,y%);"    "
  580 NEXT
  590 COLOUR 128
  600 FOR x%=13 TO 38 STEP 5
  610 PRINT TAB(x%,y%);" "
  620 NEXT
  630 ENDPROC
  640 DEF PROCcoin(x%,y%)
  650 COLOUR 130
  660 COLOUR 0
  670 PRINT TAB(x%,y%);"O"
  680 COLOUR 128
  690 COLOUR 3
  700 ENDPROC
