import { useState } from 'react';
import type { Service, Enrolments, StudentId } from '../types';
import { INIT_SERVICES, INIT_ENROLMENTS } from '../data/services';

export function useServices() {
  const [services,   setServices]   = useState(INIT_SERVICES);
  const [enrolments, setEnrolments] = useState<Enrolments>(INIT_ENROLMENTS);
  const [nextId,     setNextId]     = useState(20);

  // ── Catalogue CRUD ──────────────────────────────────────────────────────
  function addService(data) {
    const id = 'svc-' + nextId;
    setServices(ss => [...ss, { ...data, id, active: true }]);
    setNextId(n => n + 1);
    return id;
  }

  function updateService(id, data) {
    setServices(ss => ss.map(s => s.id === id ? { ...data, id } : s));
  }

  function toggleService(id) {
    setServices(ss => ss.map(s => s.id === id ? { ...s, active: !s.active } : s));
  }

  function deleteService(id) {
    setServices(ss => ss.filter(s => s.id !== id));
    // remove from all enrolments
    setEnrolments(e => {
      const next = { ...e };
      Object.keys(next).forEach(sid => {
        next[sid] = (next[sid] || []).filter(svcId => svcId !== id);
      });
      return next;
    });
  }

  // ── Enrolment ───────────────────────────────────────────────────────────
  function enrolStudent(studentId, serviceId) {
    setEnrolments(e => ({
      ...e,
      [studentId]: [...new Set([...(e[studentId] || []), serviceId])],
    }));
  }

  function unenrolStudent(studentId, serviceId) {
    setEnrolments(e => ({
      ...e,
      [studentId]: (e[studentId] || []).filter(id => id !== serviceId),
    }));
  }

  function setStudentServices(studentId: StudentId, serviceIds: string[]) {
    setEnrolments(e => ({ ...e, [studentId]: serviceIds }));
  }

  // Set the full roster for ONE service at once (service-centric assignment) —
  // adds the service to each selected student and removes it from the rest.
  function setServiceRoster(serviceId: string, studentIds: StudentId[]) {
    const wanted = new Set(studentIds);
    setEnrolments(e => {
      const next = { ...e };
      // ensure every student key we might touch exists
      const allIds = new Set([...Object.keys(next), ...studentIds]);
      allIds.forEach(sid => {
        const has = (next[sid] || []).includes(serviceId);
        if (wanted.has(sid) && !has) next[sid] = [...(next[sid] || []), serviceId];
        else if (!wanted.has(sid) && has) next[sid] = (next[sid] || []).filter(id => id !== serviceId);
      });
      return next;
    });
  }

  // Which students are enrolled in a given service
  function studentsInService(serviceId: string, allStudents: any[]) {
    return allStudents.filter(s => (enrolments[s.id] || []).includes(serviceId));
  }

  // ── Derived helpers ─────────────────────────────────────────────────────
  // Returns fully-resolved service objects for a given student
  function studentServices(studentId) {
    return (enrolments[studentId] || [])
      .map(id => services.find(s => s.id === id))
      .filter(Boolean);
  }

  // Services available for a student based on their type (day/boarding)
  function availableFor(student) {
    return services.filter(s =>
      s.active && (s.applicableTo === 'all' || s.applicableTo === (student.boarding ? 'boarding' : 'day'))
    );
  }

  return {
    services,
    enrolments,
    addService,
    updateService,
    toggleService,
    deleteService,
    enrolStudent,
    unenrolStudent,
    setStudentServices,
    setServiceRoster,
    studentsInService,
    studentServices,
    availableFor,
  };
}
