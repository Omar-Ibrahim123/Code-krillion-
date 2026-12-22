import { World, type WorldProps } from "@/src/world/World";

/** Every page sits on the same painted world, parked at some depth. */
export function Scene({ children, ...world }: WorldProps & { children: React.ReactNode }) {
  return (
    <>
      <World {...world} />
      <div className="relative z-10 flex min-h-dvh flex-col">{children}</div>
    </>
  );
}
