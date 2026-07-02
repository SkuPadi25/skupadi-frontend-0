import { useState, useCallback, useMemo } from 'react';

let _seq = 0;
const nid = (p) => `${p}-${Date.now().toString(36)}-${(_seq++).toString(36)}`;

// ── Institution types — one model, four sets of labels (PRD §4 generalised) ──
export const INSTITUTION_TYPES = {
  school: {
    label: 'K–12 School',
    sub: 'Nigerian nursery, primary & secondary',
    icon: 'building',
    tiers: { group: 'Group', cls: 'Class', subclass: 'Subclass' },
    example: 'Junior Secondary › JSS 1 › 1A',
  },
  international: {
    label: 'International School',
    sub: 'British / IB / American curriculum',
    icon: 'globe',
    tiers: { group: 'Stage', cls: 'Year', subclass: 'Stream' },
    example: 'Key Stage 3 › Year 7 › 7 Blue',
  },
  university: {
    label: 'University / Tertiary',
    sub: 'Faculties & departments',
    icon: 'student',
    tiers: { group: 'Faculty', cls: 'Department', subclass: 'Level' },
    example: 'Sciences › Computer Science › 200 Level',
  },
  vocational: {
    label: 'Vocational / Training',
    sub: 'Programmes & cohorts',
    icon: 'tools',
    tiers: { group: 'Programme', cls: 'Cohort', subclass: 'Batch' },
    example: 'Fashion Design › 2025 Cohort › Batch B',
  },
};

// Seed tree matching the existing students (Nigerian secondary, Class Only)
function seedTree() {
  const cls = (name) => ({ id: nid('cls'), name, subclasses: [] });
  return [
    { id: nid('grp'), name: 'Junior Secondary', classes: [cls('JSS 1'), cls('JSS 2'), cls('JSS 3')] },
    { id: nid('grp'), name: 'Senior Secondary', classes: [cls('SS 1'), cls('SS 2'), cls('SS 3')] },
  ];
}

/**
 * useAcademicConfig — the class structure.
 *
 * institutionType + structureModel are LOCKED once any student exists, because
 * every student attaches to a node and every bill computes against its class.
 * Additive changes (new groups/classes/subclasses) and renames stay allowed;
 * deleting a node that still has students is blocked.
 */
export function useAcademicConfig({ students = [] }: { students?: any[] } = {}) {
  const [institutionType, setInstitutionType] = useState('school');
  const [structureModel, setStructureModel] = useState('class-only'); // 'class-only' | 'class-subclass'
  const [groups, setGroups] = useState<any[]>(seedTree);

  // Demo-only override so reviewers can experience the pre-onboarding (unlocked)
  // state even though the seed already has students.
  const [simulatePreOnboarding, setSimulatePreOnboarding] = useState(false);

  const studentCountByClass = useMemo(() => {
    const m: Record<string, number> = {};
    students.forEach((s: any) => { m[s.cls] = (m[s.cls] || 0) + 1; });
    return m;
  }, [students]);

  const studentsExist = students.length > 0 && !simulatePreOnboarding;
  const locked = studentsExist; // type + model locked

  const tiers = INSTITUTION_TYPES[institutionType].tiers;

  // ── Structural choices (locked after onboarding) ──────────────────────────
  const changeType = useCallback((type) => {
    if (locked) return { error: 'Institution type is locked once students are onboarded.' };
    setInstitutionType(type);
    return { ok: true };
  }, [locked]);

  const changeModel = useCallback((model) => {
    if (locked) return { error: 'Structure model is locked once students are onboarded.' };
    setStructureModel(model);
    return { ok: true };
  }, [locked]);

  // ── Additive ops (always allowed) ─────────────────────────────────────────
  const addGroup = useCallback((name) => {
    setGroups(g => [...g, { id: nid('grp'), name: name || 'New ' + tiers.group, classes: [] }]);
  }, [tiers.group]);

  const addClass = useCallback((groupId, name) => {
    setGroups(g => g.map(grp => grp.id === groupId
      ? { ...grp, classes: [...grp.classes, { id: nid('cls'), name: name || 'New ' + tiers.cls, subclasses: [] }] }
      : grp));
  }, [tiers.cls]);

  const addSubclass = useCallback((groupId, classId, name) => {
    setGroups(g => g.map(grp => grp.id === groupId ? {
      ...grp,
      classes: grp.classes.map(c => c.id === classId
        ? { ...c, subclasses: [...c.subclasses, { id: nid('sub'), name: name || 'New ' + tiers.subclass }] }
        : c),
    } : grp));
  }, [tiers.subclass]);

  const renameNode = useCallback((kind, ids, name) => {
    setGroups(g => g.map(grp => {
      if (kind === 'group' && grp.id === ids.groupId) return { ...grp, name };
      if (grp.id !== ids.groupId) return grp;
      return {
        ...grp,
        classes: grp.classes.map(c => {
          if (kind === 'class' && c.id === ids.classId) return { ...c, name };
          if (kind === 'subclass' && c.id === ids.classId) {
            return { ...c, subclasses: c.subclasses.map(s => s.id === ids.subId ? { ...s, name } : s) };
          }
          return c;
        }),
      };
    }));
  }, []);

  // ── Delete (blocked if the node still has students) ───────────────────────
  const classHasStudents = useCallback((className) => (studentCountByClass[className] || 0) > 0, [studentCountByClass]);

  const deleteGroup = useCallback((groupId) => {
    const grp = groups.find(g => g.id === groupId);
    if (grp && grp.classes.some(c => classHasStudents(c.name)))
      return { error: 'This group has classes with students. Move them first.' };
    setGroups(g => g.filter(x => x.id !== groupId));
    return { ok: true };
  }, [groups, classHasStudents]);

  const deleteClass = useCallback((groupId, classId) => {
    const grp = groups.find(g => g.id === groupId);
    const c = grp?.classes.find(x => x.id === classId);
    if (c && classHasStudents(c.name))
      return { error: `${c.name} has ${studentCountByClass[c.name]} student(s). Move them before deleting.` };
    setGroups(g => g.map(grp => grp.id === groupId ? { ...grp, classes: grp.classes.filter(x => x.id !== classId) } : grp));
    return { ok: true };
  }, [groups, classHasStudents, studentCountByClass]);

  const deleteSubclass = useCallback((groupId, classId, subId) => {
    setGroups(g => g.map(grp => grp.id === groupId ? {
      ...grp,
      classes: grp.classes.map(c => c.id === classId ? { ...c, subclasses: c.subclasses.filter(s => s.id !== subId) } : c),
    } : grp));
    return { ok: true };
  }, []);

  // Flat list of class names — what the rest of the app consumes
  const classList = useMemo(
    () => groups.flatMap(g => g.classes.map(c => c.name)),
    [groups],
  );

  return {
    institutionType, structureModel, groups, tiers, locked, studentsExist,
    studentCountByClass, classList,
    simulatePreOnboarding, setSimulatePreOnboarding,
    changeType, changeModel,
    addGroup, addClass, addSubclass, renameNode,
    deleteGroup, deleteClass, deleteSubclass,
  };
}
