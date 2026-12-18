"""Run from the Simulation directory. SI units unless labeled."""
import argparse, csv, math, time
from pathlib import Path
import mujoco as mj

ROOT = Path(__file__).resolve().parent
FIELDS = ['time_s','tilt_deg','target_deg','arm_deg','arm_deg_s','torque_Nm','acc_z_m_s2']
def run(torque=0.65, speed=6.0, mu=0.75, start='back', show=False, frame=None):
    m = mj.MjModel.from_xml_path(str(ROOT/'turtle.xml'))
    m.geom_friction[:,0] = mu
    d = mj.MjData(m)
    if start == 'up':
        d.qpos[3:7] = [1,0,0,0]
    if start == 'side':
        d.qpos[3:7] = [2**-.5,2**-.5,0,0]
        d.qpos[2] = .081
    mj.mj_forward(m,d)
    window = None
    if show:
        import mujoco.viewer as viewer
        window = viewer.launch_passive(m,d)
        window.cam.distance = .69
        window.cam.lookat[:] = [.09,0,.065]
        window.cam.azimuth = 115
        window.cam.elevation = -21
    clock = time.monotonic()
    rows,acc = [],[]
    recover=False
    for i in range(4000):
        if 200 <= i < 300:
            acc.append(d.sensordata[2])
        if i == 300:
            recover = sum(acc)/len(acc) < -8.5
        target = max(0,min(3.01942,3*(d.time-.3),3*(2.6-d.time))) if recover else 0
        # PD controller and linear torque-speed envelope. Full braking allowed.
        q, v = d.sensordata[3], d.qvel[6]
        request = 12*(target-q)-.12*v
        cap = torque*max(0,1-abs(v)/speed) if request*v>0 else torque
        d.ctrl[0] = max(-cap,min(cap,request))
        if i%10 == 0:
            tilt = math.degrees(math.acos(max(-1,min(1,d.xmat[1,8]))))
            rows.append([d.time,tilt,math.degrees(target),math.degrees(q),
                         math.degrees(v),float(d.ctrl[0]),d.sensordata[2]])
            if frame and i%40==0: frame(m,d)
            if window:
                if not window.is_running():break
                window.sync()
                time.sleep(max(0,clock+d.time*1.4-time.monotonic()))
        mj.mj_step(m,d)
    if window:window.close()
    passed=len(rows)==400 and all(r[1]<10 and abs(r[3])<5 for r in rows[-50:])
    return passed,rows

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--start',choices=['up','back','side'],default='back')
    p.add_argument('--headless',action='store_true')
    p.add_argument('--torque',type=float,default=.65,help='Stall torque in Nm')
    p.add_argument('--speed',type=float,default=6,help='No-load speed in rad/s')
    p.add_argument('--mu',type=float,default=.75,help='Sliding friction')
    args=p.parse_args()
    if min(args.torque,args.speed,args.mu)<=0:p.error('Use positive values')
    passed,rows=run(args.torque,args.speed,args.mu,args.start,not args.headless)
    with open('run.csv','w',newline='') as f:
        w=csv.writer(f);w.writerow(FIELDS);w.writerows(rows)
    print('PASS' if passed else 'FAILED OR INCOMPLETE',f'| final tilt {rows[-1][1]:.2f} deg | run.csv')
