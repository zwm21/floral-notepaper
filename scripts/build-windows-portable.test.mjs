import { describe, expect, test } from "vitest";
import { computeBuildInfo } from "./build-windows-portable.mjs";

const common = {
  baseVersion: "1.2.0",
  totalCommitCount: 387,
  versionBaseCommit: "d865d30000000000000000000000000000000000",
  commitsSinceVersion: 6,
  commit: "fbd71ce0000000000000000000000000000000000",
  shortCommit: "fbd71ce",
  branch: "main",
  builtAt: "2026-12-13T00:00:00.000Z",
};

describe("Windows portable dynamic version", () => {
  test("the build number counts commits since the last version change", () => {
    const info = computeBuildInfo({
      ...common,
      dirty: false,
    });

    expect(info.buildNumber).toBe(6);
    expect(info.dynamicVersion).toBe("1.2.0.6");
    expect(info.windowsVersion).toBe("1.2.0.6");
    expect(info.semverVersion).toBe("1.2.0+6");
    expect(info.artifactStem).toBe("floral-notepaper-1.2.0.6-x64-portable");
    expect(info.executableName).toBe("floral-notepaper.exe");
    expect(info.totalCommitCount).toBe(387);
    expect(info.versionBaseCommit).toBe(common.versionBaseCommit);
    expect(info.commitsSinceVersion).toBe(6);
    expect(info.dirtyHash).toBeNull();
  });

  test("dirty builds keep the same commit count and add only a fingerprint", () => {
    const info = computeBuildInfo({
      ...common,
      dirty: true,
      dirtyHash: "deadbeef",
    });

    expect(info.buildNumber).toBe(6);
    expect(info.dynamicVersion).toBe("1.2.0.6");
    expect(info.windowsVersion).toBe("1.2.0.6");
    expect(info.semverVersion).toBe("1.2.0+6");
    expect(info.artifactStem).toBe("floral-notepaper-1.2.0.6-x64-portable-ddeadbeef");
    expect(info.dirtyHash).toBe("deadbeef");
  });

  test("build numbers are not zero-padded in package names", () => {
    const info = computeBuildInfo({
      ...common,
      commitsSinceVersion: 4,
      dirty: false,
    });

    expect(info.dynamicVersion).toBe("1.2.0.4");
    expect(info.windowsVersion).toBe("1.2.0.4");
    expect(info.semverVersion).toBe("1.2.0+4");
    expect(info.artifactStem).toBe("floral-notepaper-1.2.0.4-x64-portable");
  });

  test("dirty builds require a content fingerprint", () => {
    expect(() =>
      computeBuildInfo({
        ...common,
        dirty: true,
      }),
    ).toThrow(/workspace fingerprint/);
  });

  test("Windows build numbers above 65535 are rejected", () => {
    expect(() =>
      computeBuildInfo({
        ...common,
        commitsSinceVersion: 65_536,
        dirty: false,
      }),
    ).toThrow(/exceeds 65535/);
  });

  test("the largest supported build number is accepted", () => {
    const info = computeBuildInfo({
      ...common,
      commitsSinceVersion: 65_535,
      dirty: false,
    });

    expect(info.buildNumber).toBe(65_535);
  });

  test("base versions must be stable three-part SemVer", () => {
    for (const baseVersion of ["1.2", "v1.2.0", "1.02.0", "1.2.0-beta.1"]) {
      expect(() =>
        computeBuildInfo({
          ...common,
          baseVersion,
          dirty: false,
        }),
      ).toThrow(/stable MAJOR.MINOR.PATCH/);
    }
  });

  test("base version parts must fit Windows 16-bit version fields", () => {
    expect(() =>
      computeBuildInfo({
        ...common,
        baseVersion: "1.2.65536",
        dirty: false,
      }),
    ).toThrow(/above 65535/);
  });
});
