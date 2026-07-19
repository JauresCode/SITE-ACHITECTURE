import ScrollStorySequence from "@/components/scroll-story";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 bg-black">
      <ScrollStorySequence
        scrub={1}
        autoplayFps={24}
        sequences={[
          {
            folder: "/sequence-1",
            frameCount: 120,
            startIndex: 1,
            filePrefix: "ezgif-frame-",
            fileExtension: "jpg",
            padLength: 3,
            vh: 300,
            label: "Entrée",
          },
          {
            folder: "/sequence-2",
            frameCount: 120,
            startIndex: 1,
            filePrefix: "ezgif-frame-",
            fileExtension: "jpg",
            padLength: 3,
            vh: 300,
            label: "Galerie",
            hotspots: [
              {
                id: "galerie-oeuvre-1",
                // Trajectoire : le point suit l'œuvre entre l'image 40 et l'image 80
                // de la séquence 2 (interpolation linéaire entre les 3 points ici).
                keyframes: [
                  { frame: 40, x: 42, y: 58 },
                  { frame: 60, x: 50, y: 55 },
                  { frame: 80, x: 58, y: 52 },
                ],
                title: "Œuvre exposée",
                description:
                  "Un aperçu de la pièce maîtresse de la galerie, visible uniquement entre les images 40 et 80 de cette séquence.",
              },
            ],
          },
          {
            folder: "/sequence-3",
            frameCount: 120,
            startIndex: 1,
            filePrefix: "ezgif-frame-",
            fileExtension: "jpg",
            padLength: 3,
            vh: 300,
            label: "Exposition",
          },
        ]}
      />
    </div>
  );
}
