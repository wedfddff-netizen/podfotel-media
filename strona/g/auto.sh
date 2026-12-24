# po gotowych zdjeciach: wycinanie, a na koncu zdjecia "w drodze"
cd /content/pf
for n in p_beige p_teal p_black sc_lay; do while [ ! -f /content/out/$n.png ]; do sleep 2; done; python cut.py isnet-general-use x_$n=$n.png; done > /content/out/cut2.txt 2>&1 &
sleep 60; python gen3.py j5.json > /content/out/log5.txt 2>&1
