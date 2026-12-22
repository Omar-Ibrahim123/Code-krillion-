import { World, type WorldProps } from "@/src/world/World";

/** Every page sits on the same painted world, parked at some depth. The taskbar covers the last 48px. */
export function Scene({ children, ...world }: WorldProps & { children: React.ReactNode }) {
  return (
    <>
      <World {...world} />
      <div className="ui relative z-10 flex flex-col pb-12">{children}</div>
    </>
  );
}
