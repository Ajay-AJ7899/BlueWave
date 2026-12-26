function SplineBackdrop() {
  return (
    <>
      <div className="fixed inset-0 z-0">
        <spline-viewer
          id="logo"
          loading-anim-type="spinner-small"
          url="https://prod.spline.design/FUtAeMnsdQaCi0op/scene.splinecode"
          className="spline-canvas"
        ></spline-viewer>
      </div>

      <div className="pointer-events-none fixed inset-0 z-10 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.72),_rgba(255,255,255,0.26)_38%,_rgba(237,244,255,0.18)_58%,_rgba(230,240,255,0.2)_100%)]" />
      <div className="pointer-events-none fixed inset-0 z-10 bg-[linear-gradient(180deg,rgba(246,249,255,0.6)_0%,rgba(244,248,255,0.18)_24%,rgba(244,248,255,0.04)_48%,rgba(244,248,255,0.2)_100%)]" />
    </>
  );
}

export default SplineBackdrop;
