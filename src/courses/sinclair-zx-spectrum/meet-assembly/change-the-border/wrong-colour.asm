; expect: is blue, not green
; Meet Assembly, stage 1: change the border.
; The border turns red. Make it green.
 org 32768
start:
 ld a,1              ; the colour: 2 is red
 out ($FE),a         ; send A to the border
hold:
 jr hold             ; stay here
 end start
