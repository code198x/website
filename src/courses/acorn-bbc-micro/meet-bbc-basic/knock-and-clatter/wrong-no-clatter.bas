    1 REM expect: channel 0
   10 MODE 1
   20 polish=.025+RND(15)/1000
   30 one%=0
   40 two%=0
   50 PROCboard
   60 PROCscores
   70 FOR turn%=1 TO 10
   80 player%=2-turn% MOD 2
   90 PROCshove(6+turn%)
  100 IF player%=1 THEN one%=one%+score% ELSE two%=two%+score%
  110 PROCscores
  120 NEXT
  130 IF one%>two% THEN PRINT TAB(0,19);"Player 1 wins!                 "
  140 IF two%>one% THEN PRINT TAB(0,19);"Player 2 wins!                 "
  150 IF one%=two% THEN PRINT TAB(0,19);"A draw                         "
  160 PRINT TAB(0,23);
  170 END
  180 DEF PROCshove(y%)
  190 PRINT TAB(0,y%);player%
  200 PRINT TAB(0,19);"Player ";player%;": press a key to shove"
  210 PROCmeter
  220 end%=2+FNdistance(power%)
  230 PROCslide(end%,y%)
  240 score%=FNscore(end%)
  250 IF score%>0 THEN PRINT TAB(0,19);"Bed ";score%;"!                         ":SOUND 1,-12,100+score%*8,6
  260 IF score%=0 THEN PRINT TAB(0,19);"No score                       ":SOUND 1,-12,20,6
  270 IF score%<0 THEN PRINT TAB(0,19);"Off the end: lose 5            ":SOUND 1,-12,5,10
  280 PROCwait(150)
  290 ENDPROC
  300 DEF PROCscores
  310 PRINT TAB(0,3);"Player 1: ";one%;"  "
  320 PRINT TAB(26,3);"Player 2: ";two%;"  "
  330 ENDPROC
  340 DEF FNscore(x%)
  350 IF x%>38 THEN =-5
  360 IF x%<13 THEN =0
  370 IF (x%-13) MOD 5=0 THEN =0
  380 =(x%-13) DIV 5+1
  390 DEF FNdistance(power%)=INT(power%*power%*polish)
  400 DEF PROCmeter
  410 PRINT TAB(0,21);"                                       "
  420 power%=0
  430 way%=1
  440 *FX 15,1
  450 REPEAT
  460 IF way%=1 THEN COLOUR 129 ELSE COLOUR 128
  470 PRINT TAB(power%,21);" "
  480 COLOUR 128
  490 power%=power%+way%
  500 IF power%=0 OR power%=38 THEN way%=-way%
  510 key%=INKEY(2)
  520 UNTIL key%<>-1
  530 ENDPROC
  540 DEF PROCslide(end%,y%)
  550 LOCAL x%
  560 x%=2
  570 REPEAT
  580 PROCrow(y%)
  590 IF x%<39 THEN PROCcoin(x%,y%)
  600 PROCwait(40/(end%-x%+4))
  610 x%=x%+1
  620 UNTIL x%>end% OR x%>39
  630 ENDPROC
  640 DEF PROCwait(t%)
  650 TIME=0
  660 REPEAT UNTIL TIME>=t%
  670 ENDPROC
  680 DEF PROCboard
  690 PRINT TAB(12,1);"SHOVE HA'PENNY"
  700 FOR x%=1 TO 5
  710 PRINT TAB(10+5*x%,5);x%
  720 NEXT
  730 FOR y%=7 TO 16
  740 PROCrow(y%)
  750 NEXT
  760 ENDPROC
  770 DEF PROCrow(y%)
  780 LOCAL x%
  790 COLOUR 130
  800 PRINT TAB(2,y%);"           "
  810 FOR x%=14 TO 34 STEP 5
  820 PRINT TAB(x%,y%);"    "
  830 NEXT
  840 COLOUR 128
  850 FOR x%=13 TO 38 STEP 5
  860 PRINT TAB(x%,y%);" "
  870 NEXT
  880 ENDPROC
  890 DEF PROCcoin(x%,y%)
  900 COLOUR 130
  910 IF player%=1 THEN COLOUR 1 ELSE COLOUR 0
  920 PRINT TAB(x%,y%);"O"
  930 COLOUR 128
  940 COLOUR 3
  950 ENDPROC
