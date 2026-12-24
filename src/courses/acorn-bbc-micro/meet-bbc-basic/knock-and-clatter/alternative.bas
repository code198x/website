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
  180 DEF PROCring(s%)
  190 IF s%<0 THEN SOUND 0,-15,6,8:ENDPROC
  200 IF s%=0 THEN SOUND 2,-15,5,10:ENDPROC
  210 SOUND 2,-10,50+20*s%,3
  220 SOUND 2,-10,60+20*s%,3
  230 ENDPROC
  240 DEF PROCshove(y%)
  250 PRINT TAB(0,y%);player%
  260 PRINT TAB(0,19);"Player ";player%;": press a key to shove"
  270 PROCmeter
  280 end%=2+FNdistance(power%)
  290 PROCslide(end%,y%)
  300 score%=FNscore(end%)
  310 IF score%>0 THEN PRINT TAB(0,19);"Bed ";score%;"!                         "
  320 IF score%=0 THEN PRINT TAB(0,19);"No score                       "
  330 IF score%<0 THEN PRINT TAB(0,19);"Off the end: lose 5            "
  340 PROCring(score%)
  350 PROCwait(150)
  360 ENDPROC
  370 DEF PROCscores
  380 PRINT TAB(0,3);"Player 1: ";one%;"  "
  390 PRINT TAB(26,3);"Player 2: ";two%;"  "
  400 ENDPROC
  410 DEF FNscore(x%)
  420 IF x%>38 THEN =-5
  430 IF x%<13 THEN =0
  440 IF (x%-13) MOD 5=0 THEN =0
  450 =(x%-13) DIV 5+1
  460 DEF FNdistance(power%)=INT(power%*power%*polish)
  470 DEF PROCmeter
  480 PRINT TAB(0,21);"                                       "
  490 power%=0
  500 way%=1
  510 *FX 15,1
  520 REPEAT
  530 IF way%=1 THEN COLOUR 129 ELSE COLOUR 128
  540 PRINT TAB(power%,21);" "
  550 COLOUR 128
  560 power%=power%+way%
  570 IF power%=0 OR power%=38 THEN way%=-way%
  580 key%=INKEY(2)
  590 UNTIL key%<>-1
  600 ENDPROC
  610 DEF PROCslide(end%,y%)
  620 LOCAL x%
  630 x%=2
  640 REPEAT
  650 PROCrow(y%)
  660 IF x%<39 THEN PROCcoin(x%,y%)
  670 PROCwait(40/(end%-x%+4))
  680 x%=x%+1
  690 UNTIL x%>end% OR x%>39
  700 ENDPROC
  710 DEF PROCwait(t%)
  720 TIME=0
  730 REPEAT UNTIL TIME>=t%
  740 ENDPROC
  750 DEF PROCboard
  760 PRINT TAB(12,1);"SHOVE HA'PENNY"
  770 FOR x%=1 TO 5
  780 PRINT TAB(10+5*x%,5);x%
  790 NEXT
  800 FOR y%=7 TO 16
  810 PROCrow(y%)
  820 NEXT
  830 ENDPROC
  840 DEF PROCrow(y%)
  850 LOCAL x%
  860 COLOUR 130
  870 PRINT TAB(2,y%);"           "
  880 FOR x%=14 TO 34 STEP 5
  890 PRINT TAB(x%,y%);"    "
  900 NEXT
  910 COLOUR 128
  920 FOR x%=13 TO 38 STEP 5
  930 PRINT TAB(x%,y%);" "
  940 NEXT
  950 ENDPROC
  960 DEF PROCcoin(x%,y%)
  970 COLOUR 130
  980 IF player%=1 THEN COLOUR 1 ELSE COLOUR 0
  990 PRINT TAB(x%,y%);"O"
 1000 COLOUR 128
 1010 COLOUR 3
 1020 ENDPROC
