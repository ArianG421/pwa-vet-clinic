import { PawLoader } from "@/components/paw-loader";

// Shown inside the frame while the next page is prepared on the server.
export default function Loading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <PawLoader />
    </div>
  );
}
