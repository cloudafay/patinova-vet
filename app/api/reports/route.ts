import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import dbConnect from '@/lib/mongodb';
import Report from '@/models/Report';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }

    await dbConnect();
    const reports = await Report.find({}).sort({ reportDate: -1 });
    return NextResponse.json(reports);
  } catch (error) {
    console.error('Error fetching reports:', error);
    return NextResponse.json({ error: 'Raporlar alınamadı' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
    }

    await dbConnect();
    const body = await request.json();
    
    // Prepare report data with defaults and validation
    const reportData: any = {
      petId: body.petId,
      petName: body.petName || '',
      vetId: body.vetId || session.user?.id || 'default-vet-id',
      vetName: body.vetName || session.user?.name || 'Demo Veteriner',
      reportType: body.reportType,
      reportDate: body.reportDate ? new Date(body.reportDate) : new Date(),
      status: body.status === 'in progress' ? 'in-progress' : (body.status || 'pending'),
      findings: body.findings || '',
      diagnosis: body.diagnosis || 'Teşhis bekleniyor',
      recommendations: body.recommendations || 'Öneriler bekleniyor',
      priority: body.priority === 'normal' ? 'medium' : (body.priority || 'medium'),
      notes: body.notes || '',
    };

    // Validate required fields
    if (!reportData.petId || !reportData.reportType || !reportData.findings) {
      return NextResponse.json(
        { error: 'Zorunlu alanlar eksik: hayvan, rapor türü ve bulgular gereklidir' },
        { status: 400 }
      );
    }

    const report = new Report(reportData);
    await report.save();
    
    return NextResponse.json(report, { status: 201 });
  } catch (error: any) {
    console.error('Error creating report:', error);
    
    // Provide more detailed error messages
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors || {}).map((err: any) => err.message);
      return NextResponse.json(
        { 
          error: 'Doğrulama başarısız',
          details: validationErrors,
          message: validationErrors.join(', ')
        },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { 
        error: 'Rapor oluşturulamadı',
        message: error.message || 'Bilinmeyen hata oluştu'
      },
      { status: 500 }
    );
  }
}
