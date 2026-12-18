from simulate import run
import csv
with open('sweep.csv','w',newline='') as f:
    w=csv.writer(f)
    w.writerow(['stall_Nm','no_load_rad_s','mu','pass','final_tilt_deg','peak_abs_torque_Nm'])
    for t in [.2,.35,.5,.65]:
        for s in [3,4.5,6]:
            count=0
            for mu in [.4,.75,1.0]:
                ok,r=run(t,s,mu)
                w.writerow([t,s,mu,int(ok),r[-1][1],max(abs(a[5]) for a in r)])
                count+=int(ok)
            print(t,s,count,'/ 3')
