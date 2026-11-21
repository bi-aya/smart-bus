package com.smartbus.service;

import com.smartbus.model.BusPosition;
import com.smartbus.repository.PositionRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class BusService {

    private final PositionRepository repository;

    public BusService(PositionRepository repository) {
        this.repository = repository;
    }

    public List<BusPosition> positions() {
        return repository.dernieresPositions();
    }
}
