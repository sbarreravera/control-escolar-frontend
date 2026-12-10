import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Guardian } from './guardian.models';
import { AccessMonitorFilterOptions } from '../access-events/access-monitor.models';

export interface GuardianDirectoryQuery {
  schoolId:number; search?:string; academicCycleId?:number; schoolGroupId?:number; active?:boolean;
}
export interface GuardianDirectoryRow {
  guardian:Guardian;
  students:Array<{id:number;name:string;enrollmentNumber:string;cycle:string|null;grade:string|null;group:string|null}>;
}
export interface GuardianDirectoryPage {
  content:GuardianDirectoryRow[]; page:number; size:number; totalElements:number; totalPages:number;
}

@Injectable({providedIn:'root'})
export class GuardianDirectoryService {
  private readonly http=inject(HttpClient);
  private readonly endpoint='/api/v1/guardians/directory';

  private params(query:GuardianDirectoryQuery):HttpParams {
    let p=new HttpParams().set('schoolId',query.schoolId);
    if(query.search) p=p.set('search',query.search);
    if(query.academicCycleId) p=p.set('academicCycleId',query.academicCycleId);
    if(query.schoolGroupId) p=p.set('schoolGroupId',query.schoolGroupId);
    if(query.active!==undefined) p=p.set('active',query.active);
    return p;
  }

  page(query:GuardianDirectoryQuery,page:number,size:number) {
    return this.http.get<GuardianDirectoryPage>(this.endpoint,{params:this.params(query).set('page',page).set('size',size)});
  }
  filters(schoolId:number) {
    return this.http.get<AccessMonitorFilterOptions>(this.endpoint+'/filters',{params:{schoolId}});
  }
  exportExcel(query:GuardianDirectoryQuery) {
    return this.http.get(this.endpoint+'/export',{params:this.params(query),responseType:'blob'});
  }
}
