import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { StudentService } from './student.service';

describe('student directory export', () => {
  it('sends the full filtered query without page and size', () => {
    TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]});
    const service=TestBed.inject(StudentService);
    const http=TestBed.inject(HttpTestingController);
    service.exportExcel({schoolId:4,search:'Ana',academicCycleId:20,schoolGroupId:31,
      active:false,sort:'studentName',direction:'desc'}).subscribe();
    const req=http.expectOne(r=>r.url==='/api/v1/students/export');
    expect(req.request.responseType).toBe('blob');
    expect(req.request.params.get('schoolId')).toBe('4');
    expect(req.request.params.get('search')).toBe('Ana');
    expect(req.request.params.get('academicCycleId')).toBe('20');
    expect(req.request.params.get('schoolGroupId')).toBe('31');
    expect(req.request.params.get('active')).toBe('false');
    expect(req.request.params.get('direction')).toBe('desc');
    expect(req.request.params.has('page')).toBe(false);
    expect(req.request.params.has('size')).toBe(false);
    req.flush(new Blob());
    http.verify();
  });
});
