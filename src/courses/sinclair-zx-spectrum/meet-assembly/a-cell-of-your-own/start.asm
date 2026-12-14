; Meet Assembly, practice: a cell of your own.
; Cyan border. A striped byte, %10101010, at the top-left, white on red.
 org 32768
start:
                     ; your program goes here
hold:
 jr hold
 end start
