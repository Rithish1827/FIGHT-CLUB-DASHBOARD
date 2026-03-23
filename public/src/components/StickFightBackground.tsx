export const StickFightBackground = () => {
  return (
    <video
      src="https://res.cloudinary.com/dm6c8chwk/video/upload/v1774239214/FIGHT_CLUB_Background_qghzjj.mp4"
      autoPlay
      loop
      muted
      playsInline
      style={{
        position: 'fixed',
        top: '50%',
        left: '50%',
        width: '100vw',
        height: '100vh',
        objectFit: 'cover',
        transform: 'translate(-50%, -50%)',
        zIndex: 0,
        pointerEvents: 'none',
        opacity: 0.4,
        filter: 'sepia(1) hue-rotate(-50deg) saturate(5)',
      }}
    />
  );
};