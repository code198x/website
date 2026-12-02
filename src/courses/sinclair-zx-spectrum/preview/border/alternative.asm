; A different route to colour 4, waiting on the frame interrupt to hold.
 org 40000
start:
 ld b,%100
 ld a,b
 out ($FE),a
hold:
 halt
 jr hold
 end start
