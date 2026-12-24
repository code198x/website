    1 REM expect: carried on
   10 MODE 1
   20 polish=.025+RND(15)/1000
   30 player%=1
   40 total%=0
   50 PROCboard
   60 FOR coins%=1 TO 10
   70 PROCshove(6+coins%)
   80 total%=total%+score%
   90 NEXT
  100 PRINT TAB(0,19);"Done in 10 coins"
  110 PRINT TAB(0,23);
  120 END
  130 DEF PROCshove(y%)
  140 PRINT TAB(0,y%);player%
  150 PRINT TAB(0,19);"Player ";player%;": press a key to shove"
  160 PROCmeter
  170 end%=2+FNdistance(power%)
  180 PROCslide(end%,y%)
  190 score%=FNscore(end%)
  200 IF score%>0 THEN PRINT TAB(0,19);"Bed ";score%;"!                         "
  210 IF score%=0 THEN PRINT TAB(0,19);"No score                       "
  220 IF score%<0 THEN PRINT TAB(0,19);"Off the end: lose 5            "
  230 PROCwait(150)
  240 ENDPROC
  250 DEF PROCscores
  260 PRINT TAB(0,3);"Player 1: ";one%;"  "
  270 PRINT TAB(26,3);"Player 2: ";two%;"  "
  280 ENDPROC
  290 DEF FNscore(x%)
  300 IF x%>38 THEN =-5
  310 IF x%<13 THEN =0
  320 IF (x%-13) MOD 5=0 THEN =0
  330 =(x%-13) DIV 5+1
  340 DEF FNdistance(power%)=INT(power%*power%*polish)
  350 DEF PROCmeter
  360 PRINT TAB(0,21);"                                       "
  370 power%=0
  380 way%=1
  390 *FX 15,1
  400 REPEAT
  410 IF way%=1 THEN COLOUR 129 ELSE COLOUR 128
  420 PRINT TAB(power%,21);" "
  430 COLOUR 128
  440 power%=power%+way%
  450 IF power%=0 OR power%=38 THEN way%=-way%
  460 key%=INKEY(2)
  470 UNTIL key%<>-1
  480 ENDPROC
  490 DEF PROCslide(end%,y%)
  500 LOCAL x%
  510 x%=2
  520 REPEAT
  530 PROCrow(y%)
  540 IF x%<39 THEN PROCcoin(x%,y%)
  550 PROCwait(40/(end%-x%+4))
  560 x%=x%+1
  570 UNTIL x%>end% OR x%>39
  580 ENDPROC
  590 DEF PROCwait(t%)
  600 TIME=0
  610 REPEAT UNTIL TIME>=t%
  620 ENDPROC
  630 DEF PROCboard
  640 PRINT TAB(12,1);"SHOVE HA'PENNY"
  650 FOR x%=1 TO 5
  660 PRINT TAB(10+5*x%,5);x%
  670 NEXT
  680 FOR y%=7 TO 16
  690 PROCrow(y%)
  700 NEXT
  710 ENDPROC
  720 DEF PROCrow(y%)
  730 LOCAL x%
  740 COLOUR 130
  750 PRINT TAB(2,y%);"           "
  760 FOR x%=14 TO 34 STEP 5
  770 PRINT TAB(x%,y%);"    "
  780 NEXT
  790 COLOUR 128
  800 FOR x%=13 TO 38 STEP 5
  810 PRINT TAB(x%,y%);" "
  820 NEXT
  830 ENDPROC
  840 DEF PROCcoin(x%,y%)
  850 COLOUR 130
  860 IF player%=1 THEN COLOUR 1 ELSE COLOUR 0
  870 PRINT TAB(x%,y%);"O"
  880 COLOUR 128
  890 COLOUR 3
  900 ENDPROC
